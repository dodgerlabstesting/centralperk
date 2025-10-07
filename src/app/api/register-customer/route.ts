import { NextRequest, NextResponse } from 'next/server';
import {
  sanitizeInput,
  isValidPhone,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  validatePayloadSize,
  detectInjectionPatterns,
  generateSecureId
} from '@/lib/security';
import getClient, { SafeQuery, safeFindOne, safeInsertOne } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Rate limit: 10 registrations per hour per IP
const registerCustomerRateLimit = createRateLimiter(10, 60 * 60 * 1000);

export async function POST(req: NextRequest) {
  try {
    // Check payload size (max 10KB)
    if (!validatePayloadSize(req, 10 * 1024)) {
      logSecurityEvent('REGISTER_CUSTOMER_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413 }
      ));
    }

    // Apply rate limiting
    const rateCheck = registerCustomerRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('REGISTER_CUSTOMER_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 3600000);
    }

    // Parse and sanitize request body
    const body = await req.json();
    const sanitizedBody = sanitizeInput(body);
    const { name, phone } = sanitizedBody;

    // Input validation
    const errors: string[] = [];

    // Validate name
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      errors.push('Name must be at least 2 characters long');
    } else if (name.length > 100) {
      errors.push('Name is too long (max 100 characters)');
    } else if (!/^[a-zA-Z\s]+$/.test(name.trim())) {
      // Username must contain only alphabets and spaces, no numbers or symbols
      errors.push('Name must contain only alphabets');
    } else if (detectInjectionPatterns(name)) {
      logSecurityEvent('REGISTER_CUSTOMER_INJECTION_ATTEMPT_NAME', req, { name: 'REDACTED' });
      errors.push('Invalid characters in name');
    }

    // Validate phone
    if (!phone || typeof phone !== 'string') {
      errors.push('Phone number is required');
    } else if (!isValidPhone(phone)) {
      errors.push('Invalid phone number format');
    } else if (detectInjectionPatterns(phone)) {
      logSecurityEvent('REGISTER_CUSTOMER_INJECTION_ATTEMPT_PHONE', req, { phone: 'REDACTED' });
      errors.push('Invalid characters in phone number');
    }

    if (errors.length > 0) {
      logSecurityEvent('REGISTER_CUSTOMER_VALIDATION_FAILED', req, { errors });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Validation failed', errors },
        { status: 400 }
      ));
    }

    // Connect to MongoDB
  const client = await getClient();
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const customersCollection = db.collection('Customers');

    // Check if customer already exists
    const query = SafeQuery.create().equals('phone', phone.trim()).build();
    const existingCustomer = await safeFindOne(customersCollection, query);

    if (!existingCustomer.success) {
      console.error('Error checking existing customer:', existingCustomer.error);
      logSecurityEvent('REGISTER_CUSTOMER_DATABASE_ERROR_CHECK', req, { 
        error: existingCustomer.error 
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Database error' },
        { status: 500 }
      ));
    }

    if (existingCustomer.data) {
      // Customer already exists - create JWT token and set cookie
      logSecurityEvent('REGISTER_CUSTOMER_ALREADY_EXISTS', req, { 
        phone: phone.substring(0, 3) + '***' + phone.substring(phone.length - 2)
      });
      
      // Create JWT token
      const token = jwt.sign(
        {
          userName: existingCustomer.data.name,
          userPhno: phone.trim(),
          uid: existingCustomer.data._id.toString(),
        },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      const response = NextResponse.json({
        success: true,
        message: 'Customer already registered',
        customerId: existingCustomer.data._id.toString(),
        name: existingCustomer.data.name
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
    }

    // Generate secure customer ID
    const customerId = generateSecureId('CUST');

    // Create customer document
    const customerDocument = {
      customerId,
      name: name.trim(),
      phone: phone.trim(),
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true
    };

    // Insert new customer
    const insertResult = await safeInsertOne(customersCollection, customerDocument);

    if (!insertResult.success) {
      console.error('Error inserting customer:', insertResult.error);
      logSecurityEvent('REGISTER_CUSTOMER_DATABASE_ERROR_INSERT', req, { 
        error: insertResult.error 
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Failed to register customer' },
        { status: 500 }
      ));
    }

    logSecurityEvent('REGISTER_CUSTOMER_SUCCESS', req, {
      customerId,
      phone: phone.substring(0, 3) + '***' + phone.substring(phone.length - 2),
      name: name.trim()
    });

    // Create JWT token for new customer
    const token = jwt.sign(
      {
        userName: name.trim(),
        userPhno: phone.trim(),
        uid: insertResult.insertedId,
      },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    const response = NextResponse.json({
      success: true,
      message: 'Customer registered successfully',
      customerId,
      insertedId: insertResult.insertedId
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

  } catch (error) {
    console.error('Error in register-customer API:', error);
    
    // Log security incident for unexpected errors
    logSecurityEvent('REGISTER_CUSTOMER_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    return addSecurityHeaders(NextResponse.json({ 
      success: false, 
      message: 'An unexpected error occurred. Please try again.' 
    }, { status: 500 }));
  }
}
