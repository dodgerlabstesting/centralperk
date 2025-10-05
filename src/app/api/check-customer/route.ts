import { NextRequest, NextResponse } from 'next/server';
import {
  sanitizeInput,
  isValidPhone,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  validatePayloadSize,
  detectInjectionPatterns
} from '@/lib/security';
import clientPromise, { SafeQuery, safeFindOne } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Rate limit: 20 requests per minute per IP
const checkCustomerRateLimit = createRateLimiter(20, 60 * 1000);

export async function POST(req: NextRequest) {
  try {
    // Check payload size (max 10KB)
    if (!validatePayloadSize(req, 10 * 1024)) {
      logSecurityEvent('CHECK_CUSTOMER_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413 }
      ));
    }

    // Apply rate limiting
    const rateCheck = checkCustomerRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('CHECK_CUSTOMER_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 60000);
    }

    // Parse and sanitize request body
    const body = await req.json();
    const sanitizedBody = sanitizeInput(body);
    const { phone } = sanitizedBody;

    // Input validation
    if (!phone || typeof phone !== 'string') {
      logSecurityEvent('CHECK_CUSTOMER_MISSING_PHONE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Phone number is required' },
        { status: 400 }
      ));
    }

    // Validate phone format
    if (!isValidPhone(phone)) {
      logSecurityEvent('CHECK_CUSTOMER_INVALID_PHONE', req, { phone: 'REDACTED' });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid phone number format' },
        { status: 400 }
      ));
    }

    // Check for injection patterns
    if (detectInjectionPatterns(phone)) {
      logSecurityEvent('CHECK_CUSTOMER_INJECTION_ATTEMPT', req, { phone: 'REDACTED' });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid characters in phone number' },
        { status: 400 }
      ));
    }

    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const customersCollection = db.collection('Customers');

    // Create safe query
    const query = SafeQuery.create().equals('phone', phone.trim()).build();

    // Check if customer exists
    const result = await safeFindOne(customersCollection, query, {
      projection: { name: 1, phone: 1, _id: 1 }
    });

    if (!result.success) {
      console.error('Error checking customer:', result.error);
      logSecurityEvent('CHECK_CUSTOMER_DATABASE_ERROR', req, { 
        error: result.error 
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Database error' },
        { status: 500 }
      ));
    }

    if (result.data) {
      // Customer exists - create JWT token and set cookie
      logSecurityEvent('CHECK_CUSTOMER_FOUND', req, { 
        phone: phone.substring(0, 3) + '***' + phone.substring(phone.length - 2)
      });
      
      // Create JWT token with customer data
      const token = jwt.sign(
        {
          userName: result.data.name,
          userPhno: phone.trim(),
          uid: result.data._id.toString(),
        },
        JWT_SECRET,
        { expiresIn: '30d' } // Token expires in 30 days
      );

      // Create response with cookie
      const response = NextResponse.json({
        success: true,
        exists: true,
        name: result.data.name
      });

      // Set HTTP-only cookie
      response.cookies.set('customerAuth', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60, // 30 days
        path: '/',
      });

      return addSecurityHeaders(response);
    } else {
      // Customer does not exist
      logSecurityEvent('CHECK_CUSTOMER_NOT_FOUND', req, { 
        phone: phone.substring(0, 3) + '***' + phone.substring(phone.length - 2)
      });
      
      return addSecurityHeaders(NextResponse.json({
        success: true,
        exists: false
      }));
    }

  } catch (error) {
    console.error('Error in check-customer API:', error);
    
    // Log security incident for unexpected errors
    logSecurityEvent('CHECK_CUSTOMER_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    return addSecurityHeaders(NextResponse.json({ 
      success: false, 
      message: 'An unexpected error occurred. Please try again.' 
    }, { status: 500 }));
  }
}
