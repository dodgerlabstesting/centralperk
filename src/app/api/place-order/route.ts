import { NextRequest, NextResponse } from 'next/server';
import getClient, { safeInsertOne } from '@/lib/mongodb';
import { checkCustomerAuth } from '@/lib/auth-check';
import {
  sanitizeInput,
  isValidPhone,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  detectInjectionPatterns,
  validatePayloadSize
} from '@/lib/security';

// Rate limit: 10 orders per 15 minutes per IP
const orderRateLimit = createRateLimiter(10, 15 * 60 * 1000);

export async function POST(req: NextRequest) {
  try {
    // Check customer authentication
    const customerAuth = await checkCustomerAuth(req);
    if (!customerAuth.success) {
      logSecurityEvent('ORDER_CUSTOMER_AUTH_FAILED', req, { error: customerAuth.error });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: customerAuth.error },
        { status: 401 }
      ));
    }

    // Payload size guard (50 KB)
    if (!validatePayloadSize(req, 50 * 1024)) {
      logSecurityEvent('ORDER_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: 'Request payload too large' },
          { status: 413 }
        )
      );
    }

    // Rate limiting
    const rateCheck = orderRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('ORDER_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 900000);
    }

    // Parse & sanitize
    const body = await req.json();
    const sanitizedBody = sanitizeInput(body);

    const { customerName, phno, items, totalAmount } = sanitizedBody;

    // Validation
    const errors: string[] = [];

    // Name
    if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
      errors.push('Customer name must be at least 2 characters long');
    } else if (customerName.length > 100) {
      errors.push('Customer name too long');
    } else if (detectInjectionPatterns(customerName)) {
      logSecurityEvent('INJECTION_ATTEMPT_ORDER_NAME', req, { customerName });
      errors.push('Invalid characters in customer name');
    }

    // Phone
    if (!phno || typeof phno !== 'string' || !isValidPhone(phno)) {
      errors.push('Please enter a valid phone number');
    } else if (detectInjectionPatterns(phno)) {
      logSecurityEvent('INJECTION_ATTEMPT_ORDER_PHONE', req, { phno });
      errors.push('Invalid characters in phone number');
    }

    // Items
    if (!items || !Array.isArray(items) || items.length === 0) {
      errors.push('Order must contain at least one item');
    } else if (items.length > 50) {
      errors.push('Too many items in order (max 50)');
    }

    // Total
    if (!totalAmount || typeof totalAmount !== 'number' || totalAmount <= 0 || totalAmount > 100000) {
      errors.push('Total amount must be between ₹1 and ₹1,00,000');
    }

    if (errors.length > 0) {
      logSecurityEvent('ORDER_VALIDATION_FAILED', req, { errors });
      return addSecurityHeaders(
        NextResponse.json({ success: false, message: 'Validation failed', errors }, { status: 400 })
      );
    }

    // Kolkata time/date
    const now = new Date();
    const kolkataTime = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const kolkataDate = `${year}-${month}-${day}`;

    // Generate simple cafe-friendly order ID: ORD-DDMMYY-A1B2 (e.g., ORD-051025-K7M3)
    const dateStr = day + month + year.toString().slice(-2);
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excluded I, O to avoid confusion with 1, 0
    const randomCode = 
      chars.charAt(Math.floor(Math.random() * chars.length)) +
      Math.floor(Math.random() * 10) +
      chars.charAt(Math.floor(Math.random() * chars.length)) +
      Math.floor(Math.random() * 10);
    const orderId = `ORD-${dateStr}-${randomCode}`;

    // Calculate server-side total to prevent manipulation
    let calculatedTotal = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const validatedItems = items.map((item: any, i: number) => {
      if (!item || typeof item !== 'object') {
        throw new Error(`Item ${i + 1} is invalid`);
      }
      const name = String(item.name || '').trim();
      const price = parseFloat(item.price) || 0;
      const quantity = parseInt(item.quantity) || 0;

      if (!name || detectInjectionPatterns(name)) {
        throw new Error(`Invalid name for item ${i + 1}`);
      }
      if (price <= 0 || price > 10000) {
        throw new Error(`Invalid price for item ${i + 1}`);
      }
      if (quantity <= 0 || quantity > 100) {
        throw new Error(`Invalid quantity for item ${i + 1}`);
      }

      calculatedTotal += price * quantity;

      return {
        name,
        price: Math.round(price * 100) / 100,
        quantity,
        category: item.category ? String(item.category).trim() : undefined,
        foodType: item.foodType && ['veg', 'non-veg', 'egg'].includes(item.foodType) ? item.foodType : undefined,
        total: price * quantity,
      };
    });

    // Ensure total matches (within tolerance)
    if (Math.abs(calculatedTotal - totalAmount) > 1) {
      logSecurityEvent('PRICE_MANIPULATION_ATTEMPT', req, {
        submittedTotal: totalAmount,
        calculatedTotal,
      });
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: 'Order total mismatch' },
          { status: 400 }
        )
      );
    }

    // Final sanitized order
    const orderDocument = {
      id: orderId,
      status: 'payment_verification_pending',
      time: kolkataTime,
      date: kolkataDate,
      customerName: customerName.trim(),
      phno: phno.trim(),
      items: validatedItems,
      total: calculatedTotal,
      createdAt: new Date(),
      ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
      userAgent: req.headers.get('user-agent') || 'unknown',
    };

  // Insert into DB
  const client = await getClient();
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const ordersCollection = db.collection('Orders');
    const result = await safeInsertOne(ordersCollection, orderDocument);

    if (!result.success) {
      throw new Error(result.error || 'Failed to insert order');
    }

    logSecurityEvent('ORDER_PLACED_SUCCESS', req, {
      orderId,
      customerPhone: phno.substring(0, 3) + '***' + phno.substring(phno.length - 2),
      totalAmount: calculatedTotal,
      itemCount: items.length,
    });

    return addSecurityHeaders(
      NextResponse.json({
        success: true,
        message: 'Order placed successfully',
        orderId,
        insertedId: result.insertedId,
        status: 'payment_verification_pending',
        estimatedTime: '20-30 minutes',
      })
    );
  } catch (error) {
    console.error('Error in place-order API:', error);
    logSecurityEvent('ORDER_UNEXPECTED_ERROR', req, {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return addSecurityHeaders(
      NextResponse.json(
        { success: false, message: 'An unexpected error occurred. Please try again.' },
        { status: 500 }
      )
    );
  }
}
