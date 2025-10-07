import { NextRequest, NextResponse } from 'next/server';
import {
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  validatePayloadSize,
  sanitizeInput,
  isValidPhone
} from '@/lib/security';
import getClient, { SafeQuery, safeFind } from '@/lib/mongodb';
import { checkCustomerAuth } from '@/lib/auth-check';

const getCustomerOrdersRateLimit = createRateLimiter(30, 60 * 1000);

export async function GET(req: NextRequest) {
  try {
    // Check customer authentication
    const customerAuth = await checkCustomerAuth(req);
    if (!customerAuth.success) {
      logSecurityEvent('GET_CUSTOMER_ORDERS_AUTH_FAILED', req, { error: customerAuth.error });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: customerAuth.error },
        { status: 401 }
      ));
    }

    if (!validatePayloadSize(req, 1024)) {
      logSecurityEvent('GET_CUSTOMER_ORDERS_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request too large' },
        { status: 413 }
      ));
    }

    const rateCheck = getCustomerOrdersRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('GET_CUSTOMER_ORDERS_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 60000);
    }

    // Use authenticated customer's phone number instead of query param
    const phone = customerAuth.userPhno;

    if (!phone) {
      logSecurityEvent('GET_CUSTOMER_ORDERS_MISSING_PHONE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Customer phone number not found' },
        { status: 400 }
      ));
    }

  const client = await getClient();
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const ordersCollection = db.collection('Orders');
    
    // Create safe query to find orders by phone number
    const query = SafeQuery.create()
      .equals('phno', phone)
      .build();

    const result = await safeFind(ordersCollection, query, {
      sort: { createdAt: -1, time: -1 },
      projection: {
        ipAddress: 0,
        userAgent: 0
      }
    });

    if (!result.success) {
      logSecurityEvent('GET_CUSTOMER_ORDERS_DATABASE_ERROR', req, { 
        error: result.error
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Failed to retrieve orders' },
        { status: 500 }
      ));
    }

    logSecurityEvent('GET_CUSTOMER_ORDERS_SUCCESS', req, { 
      phone: phone.substring(0, 3) + '***' + phone.substring(phone.length - 2),
      orderCount: result.data.length
    });

    return addSecurityHeaders(NextResponse.json({
      success: true,
      orders: result.data,
      count: result.data.length
    }));

  } catch (error) {
    logSecurityEvent('GET_CUSTOMER_ORDERS_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    return addSecurityHeaders(NextResponse.json(
      { success: false, message: 'An unexpected error occurred' },
      { status: 500 }
    ));
  }
}
