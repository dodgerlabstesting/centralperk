import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkRateLimit, validators, addSecurityHeaders, SIZE_LIMITS } from '@/lib/security';

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

export async function POST(req: Request) {
  try {
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') ||
                    req.headers.get('x-real-ip') ||
                    'unknown';
    const rateLimit = checkRateLimit(clientIP, 'api');

    if (!rateLimit.allowed) {
      const response = NextResponse.json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
      }, { status: 429 });
      response.headers.set('Retry-After', Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString());
      return addSecurityHeaders(response);
    }

    // Check request size
    const contentLength = parseInt(req.headers.get('content-length') || '0');
    if (contentLength > SIZE_LIMITS.requestBody) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Request too large'
      }, { status: 413 }));
    }

    const order = await req.json();

    // Input validation
    if (!order || typeof order !== 'object') {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Invalid order data'
      }, { status: 400 }));
    }

    // Validate required fields
    const customerName = validators.sanitizeString(order.customerName || '', 100);
    const phno = validators.sanitizeString(order.phno || '', 20);
    const email = validators.sanitizeString(order.email || '', 254);

    if (!customerName || !phno || !email) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Customer name, phone, and email are required'
      }, { status: 400 }));
    }

    if (!validators.email(email)) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Invalid email format'
      }, { status: 400 }));
    }

    if (!validators.phone(phno)) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Invalid phone number format'
      }, { status: 400 }));
    }

    // Validate items array
    if (!Array.isArray(order.items) || order.items.length === 0) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Order must contain at least one item'
      }, { status: 400 }));
    }

    if (order.items.length > SIZE_LIMITS.arrayItems) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Too many items in order'
      }, { status: 400 }));
    }

    // Validate and sanitize items
    const validatedItems = [];
    for (const item of order.items) {
      if (!item || typeof item !== 'object') continue;

      const validatedItem = {
        id: validators.sanitizeString(item.id || '', 50),
        name: validators.sanitizeString(item.name || '', 200),
        price: typeof item.price === 'number' && item.price >= 0 ? item.price : 0,
        quantity: typeof item.quantity === 'number' && item.quantity > 0 && item.quantity <= 100 ? item.quantity : 1
      };

      if (validatedItem.id && validatedItem.name && validatedItem.price > 0) {
        validatedItems.push(validatedItem);
      }
    }

    if (validatedItems.length === 0) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'No valid items in order'
      }, { status: 400 }));
    }

    // Generate secure order ID and timestamp
    const orderId = Math.floor(1000 + Math.random() * 9000);

    // Generate timestamp and date in Kolkata timezone
    const kolkataDateObj = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    );
    const kolkataTime = kolkataDateObj.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    // Format date as YYYY-MM-DD
    const year = kolkataDateObj.getFullYear();
    const month = String(kolkataDateObj.getMonth() + 1).padStart(2, '0');
    const day = String(kolkataDateObj.getDate()).padStart(2, '0');
    const kolkataDate = `${year}-${month}-${day}`;

    // Calculate total
    const total = validatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Create secure order object
    const secureOrder = {
      id: orderId,
      status: 'payment_verification_pending',
      time: kolkataTime,
      date: kolkataDate,
      customerName,
      phno,
      email,
      items: validatedItems,
      total: Math.round(total * 100) / 100, // Round to 2 decimal places
      createdAt: new Date(),
      ipAddress: clientIP
    };

    const client = new MongoClient(uri!);
    try {
      await client.connect();
      const db = client.db(dbName);
      const result = await db.collection('Orders').insertOne(secureOrder);

      const response = NextResponse.json({
        success: true,
        orderId: orderId,
        message: 'Order placed successfully'
      });

      return addSecurityHeaders(response);
    } finally {
      await client.close();
    }
  } catch (err) {
    console.error("Place order error:", err);
    return addSecurityHeaders(NextResponse.json({
      success: false,
      message: 'Server error'
    }, { status: 500 }));
  }
}
