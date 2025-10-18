import { NextRequest, NextResponse } from "next/server";
import getClient, { safeInsertOne } from "@/lib/mongodb";
import { checkCustomerAuth } from "@/lib/auth-check";
import {
  sanitizeInput,
  isValidPhone,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  detectInjectionPatterns,
  validatePayloadSize,
} from "@/lib/security";

// Rate limit: 10 orders per 15 minutes per IP
const orderRateLimit = createRateLimiter(10, 15 * 60 * 1000);
export async function POST(req: NextRequest) {
  try {
    // Check customer authentication
    const customerAuth = await checkCustomerAuth(req);
    console.log("callback reached", String(req.body));
    if (!customerAuth.success) {
      logSecurityEvent("ORDER_CUSTOMER_AUTH_FAILED", req, {
        error: customerAuth.error,
      });
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: customerAuth.error },
          { status: 401 }
        )
      );
    }

    // Payload size guard (50 KB)
    if (!validatePayloadSize(req, 50 * 1024)) {
      logSecurityEvent("ORDER_PAYLOAD_TOO_LARGE", req);
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: "Request payload too large" },
          { status: 413 }
        )
      );
    }

    // Rate limiting
    const rateCheck = orderRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent("ORDER_RATE_LIMIT_EXCEEDED", req);
      return createRateLimitResponse(
        rateCheck.resetTime || Date.now() + 900000
      );
    }

    // Parse & sanitize
    const body = await req.json();
    const sanitizedBody = sanitizeInput(body);

    const { customerName, phno, items } = sanitizedBody;

    // Validation
    const errors: string[] = [];

    // Name
    if (
      !customerName ||
      typeof customerName !== "string" ||
      customerName.trim().length < 2
    ) {
      errors.push("Customer name must be at least 2 characters long");
    } else if (customerName.length > 100) {
      errors.push("Customer name too long");
    } else if (detectInjectionPatterns(customerName)) {
      logSecurityEvent("INJECTION_ATTEMPT_ORDER_NAME", req, { customerName });
      errors.push("Invalid characters in customer name");
    }

    // Phone
    if (!phno || typeof phno !== "string" || !isValidPhone(phno)) {
      errors.push("Please enter a valid phone number");
    } else if (detectInjectionPatterns(phno)) {
      logSecurityEvent("INJECTION_ATTEMPT_ORDER_PHONE", req, { phno });
      errors.push("Invalid characters in phone number");
    }

    // Items - now expecting only id and quantity
    if (!items || !Array.isArray(items) || items.length === 0) {
      errors.push("Order must contain at least one item");
    } else if (items.length > 50) {
      errors.push("Too many items in order (max 50)");
    }

    if (errors.length > 0) {
      logSecurityEvent("ORDER_VALIDATION_FAILED", req, { errors });
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: "Validation failed", errors },
          { status: 400 }
        )
      );
    }

    // Kolkata time/date
    const now = new Date();
    const kolkataTime = now.toLocaleString("en-US", {
      timeZone: "Asia/Kolkata",
    });
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const kolkataDate = `${year}-${month}-${day}`;

    // Generate simple cafe-friendly order ID: ORD-DDMMYY-A1B2 (e.g., ORD-051025-K7M3)
    const dateStr = day + month + year.toString().slice(-2);
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // Excluded I, O to avoid confusion with 1, 0
    const randomCode =
      chars.charAt(Math.floor(Math.random() * chars.length)) +
      Math.floor(Math.random() * 10) +
      chars.charAt(Math.floor(Math.random() * chars.length)) +
      Math.floor(Math.random() * 10);
    const orderId = `ORD-${dateStr}-${randomCode}`;

    // Fetch menu items from database to get actual prices and details
    const client = await getClient();
    const db = client.db(process.env.DB_NAME || "CentralPerkCafe");
    const menuCollection = db.collection("Menu");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const menuDoc: any = await menuCollection.findOne({ type: "menu" });
    if (!menuDoc || !menuDoc.items) {
      logSecurityEvent("ORDER_MENU_NOT_FOUND", req);
      return addSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            message: "Menu not available. Please try again later.",
          },
          { status: 500 }
        )
      );
    }

    // Create a map of menu items by ID for quick lookup
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const menuItemsMap = new Map<string, any>(
      menuDoc.items.map((item: { id: string }) => [item.id, item])
    );

    // Validate and calculate total from database prices
    let calculatedTotal = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const validatedItems = items.map((item: any, i: number) => {
      if (!item || typeof item !== "object") {
        throw new Error(`Item ${i + 1} is invalid`);
      }

      const itemId = String(item.id || "").trim();
      const quantity = parseInt(item.quantity) || 0;

      if (!itemId) {
        throw new Error(`Item ${i + 1} is missing ID`);
      }

      if (quantity <= 0 || quantity > 100) {
        throw new Error(`Invalid quantity for item ${i + 1}`);
      }

      // Look up item in menu database
      const menuItem = menuItemsMap.get(itemId);
      if (!menuItem) {
        throw new Error(`Item ${i + 1} not found in menu`);
      }

      // Check if item is available
      if (menuItem.available === false) {
        throw new Error(`${menuItem.name} is currently unavailable`);
      }

      const price = parseFloat(menuItem.price) || 0;
      if (price <= 0) {
        throw new Error(`Invalid price for ${menuItem.name}`);
      }

      const itemTotal = price * quantity;
      calculatedTotal += itemTotal;

      return {
        id: itemId,
        name: menuItem.name,
        price: Math.round(price * 100) / 100,
        quantity,
        category: menuItem.category,
        foodType: menuItem.foodType,
        total: Math.round(itemTotal * 100) / 100,
      };
    });

    // Validate total is within reasonable bounds
    if (calculatedTotal <= 0 || calculatedTotal > 100000) {
      logSecurityEvent("ORDER_TOTAL_OUT_OF_BOUNDS", req, {
        calculatedTotal,
      });
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: "Order total out of acceptable range" },
          { status: 400 }
        )
      );
    }

    // Final sanitized order
    const orderDocument = {
      id: orderId,
      status: "payment_verification_pending",
      time: kolkataTime,
      date: kolkataDate,
      customerName: customerName.trim(),
      phno: phno.trim(),
      items: validatedItems,
      total: calculatedTotal,
      createdAt: new Date(),
      ipAddress:
        req.headers.get("x-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "unknown",
      userAgent: req.headers.get("user-agent") || "unknown",
    };

    // Insert into DB (reuse the same client and db)
    const ordersCollection = db.collection("Orders");
    const result = await safeInsertOne(ordersCollection, orderDocument);

    if (!result.success) {
      throw new Error(result.error || "Failed to insert order");
    }

    logSecurityEvent("ORDER_PLACED_SUCCESS", req, {
      orderId,
      customerPhone:
        phno.substring(0, 3) + "***" + phno.substring(phno.length - 2),
      totalAmount: calculatedTotal,
      itemCount: items.length,
    });

    return addSecurityHeaders(
      NextResponse.json({
        success: true,
        message: "Order placed successfully",
        orderId,
        insertedId: result.insertedId,
        status: "payment_verification_pending",
        estimatedTime: "20-30 minutes",
      })
    );
  } catch (error) {
    console.error("Error in place-order API:", error);
    logSecurityEvent("ORDER_UNEXPECTED_ERROR", req, {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return addSecurityHeaders(
      NextResponse.json(
        {
          success: false,
          message: "An unexpected error occurred. Please try again.",
        },
        { status: 500 }
      )
    );
  }
}
