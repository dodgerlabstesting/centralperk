import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import {
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  validatePayloadSize,
  sanitizeInput
} from '@/lib/security';
import clientPromise, { safeFind } from '@/lib/mongodb';

// Create rate limiter for order retrieval - 60 requests per minute per IP
const getOrdersRateLimit = createRateLimiter(60, 60 * 1000);

export async function GET(req: NextRequest) {
  try {
    // Check payload size (minimal for GET requests)
    if (!validatePayloadSize(req, 1024)) {
      logSecurityEvent('GET_ORDERS_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request too large' },
        { status: 413 }
      ));
    }

    // Apply rate limiting
    const rateCheck = getOrdersRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('GET_ORDERS_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 60000);
    }

    // Check authentication - require admin role for viewing all orders
    const authResult = await checkAuth('admin');
    if (!authResult.success) {
      logSecurityEvent('GET_ORDERS_AUTH_FAILED', req, { 
        error: authResult.error,
        attempted_access: 'admin_orders'
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Authentication required' },
        { status: 401 }
      ));
    }

    // Parse query parameters safely
    const url = new URL(req.url);
    const limit = Math.min(parseInt(sanitizeInput(url.searchParams.get('limit') || '100')), 1000);
    const status = sanitizeInput(url.searchParams.get('status') || '');
    const dateFrom = sanitizeInput(url.searchParams.get('dateFrom') || '');
    const dateTo = sanitizeInput(url.searchParams.get('dateTo') || '');

    // Build safe query filter
    const filter: any = {};
    
    if (status) {
      // Validate status against allowed values
      const allowedStatuses = [
        'payment_verification_pending', 
        'preparing', 
        'ready', 
        'completed', 
        'cancelled'
      ];
      if (allowedStatuses.includes(status)) {
        filter.status = status;
      }
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        const fromDate = new Date(dateFrom);
        if (!isNaN(fromDate.getTime())) {
          filter.createdAt.$gte = fromDate;
        }
      }
      if (dateTo) {
        const toDate = new Date(dateTo);
        if (!isNaN(toDate.getTime())) {
          filter.createdAt.$lte = toDate;
        }
      }
    }

    // Connect to MongoDB using secure connection
    const client = await clientPromise;
    const db = client.db(process.env.DB_NAME);
    const ordersCollection = db.collection('Orders');
    
    // Use safe find operation to prevent injection
    const result = await safeFind(ordersCollection, filter, {
      sort: { createdAt: -1, time: -1 },
      limit: limit,
      projection: {
        // Exclude sensitive information
        ipAddress: 0,
        userAgent: 0
      }
    });

    if (!result.success) {
      console.error('Failed to retrieve orders:', result.error);
      logSecurityEvent('GET_ORDERS_DATABASE_ERROR', req, { 
        error: result.error,
        userId: authResult.userId
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Failed to retrieve orders' },
        { status: 500 }
      ));
    }

    // Log successful order retrieval
    logSecurityEvent('GET_ORDERS_SUCCESS', req, { 
      userId: authResult.userId,
      role: authResult.role,
      orderCount: result.data.length,
      filter: Object.keys(filter)
    });

    console.log(`Orders retrieved by ${authResult.username}: ${result.data.length} orders`);

    // Return success response with security headers
    return addSecurityHeaders(NextResponse.json({
      success: true,
      orders: result.data,
      count: result.data.length,
      requestedBy: authResult.username
    }));

  } catch (error) {
    console.error('Error in get-orders API:', error);
    
    // Log security incident for unexpected errors
    logSecurityEvent('GET_ORDERS_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    // Return generic error message to prevent information disclosure
    return addSecurityHeaders(NextResponse.json(
      { success: false, message: 'An unexpected error occurred' },
      { status: 500 }
    ));
  }
}
