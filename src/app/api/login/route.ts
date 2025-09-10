import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import crypto from 'crypto';
import { checkRateLimit, validators, addSecurityHeaders, logSecurityEvent, SecurityEventType } from '@/lib/security';
import type { NextRequest } from 'next/server';

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

// Password hashing with salt
function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha256').toString('hex');
}

function generateSalt(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const clientIP = request.headers.get('x-forwarded-for') ||
                    request.headers.get('x-real-ip') ||
                    'unknown';
    const rateLimit = checkRateLimit(clientIP, 'login');

    if (!rateLimit.allowed) {
      logSecurityEvent(
        SecurityEventType.BRUTE_FORCE_ATTEMPT,
        request,
        {
          rateLimitExceeded: true,
          remaining: rateLimit.remaining,
          resetTime: rateLimit.resetTime
        },
        'high'
      );

      const response = NextResponse.json({
        success: false,
        message: 'Too many login attempts. Please try again later.',
        retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
      }, { status: 429 });
      response.headers.set('Retry-After', Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString());
      return addSecurityHeaders(response);
    }

    const { usernameOrEmail, password } = await request.json();

    // Input validation
    if (!usernameOrEmail || !password) {
      logSecurityEvent(
        SecurityEventType.INVALID_AUTH_ATTEMPT,
        request,
        {
          reason: 'missing_credentials',
          hasUsername: !!usernameOrEmail,
          hasPassword: !!password
        },
        'low'
      );

      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Username/email and password are required'
      }, { status: 400 }));
    }

    if (typeof usernameOrEmail !== 'string' || typeof password !== 'string') {
      logSecurityEvent(
        SecurityEventType.SUSPICIOUS_INPUT,
        request,
        {
          reason: 'invalid_data_types',
          usernameType: typeof usernameOrEmail,
          passwordType: typeof password
        },
        'medium'
      );

      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Invalid input format'
      }, { status: 400 }));
    }

    // Sanitize and validate inputs
    const sanitizedInput = validators.sanitizeString(usernameOrEmail, 254);
    const sanitizedPassword = validators.sanitizeString(password, 128);

    if (!validators.password(sanitizedPassword)) {
      logSecurityEvent(
        SecurityEventType.INVALID_AUTH_ATTEMPT,
        request,
        {
          reason: 'invalid_password_format',
          passwordLength: sanitizedPassword.length
        },
        'low'
      );

      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Password must be between 8 and 128 characters'
      }, { status: 400 }));
    }

    const client = new MongoClient(uri!);

    try {
      await client.connect();
      const db = client.db(dbName);

      // Secure query construction - prevent NoSQL injection
      const isEmail = validators.email(sanitizedInput);
      const query = isEmail
        ? { email: sanitizedInput }
        : { username: sanitizedInput };

      const user = await db.collection('Employees').findOne(query);

      if (!user) {
        logSecurityEvent(
          SecurityEventType.INVALID_AUTH_ATTEMPT,
          request,
          {
            reason: 'user_not_found',
            attemptedIdentifier: sanitizedInput,
            isEmail: isEmail
          },
          'low'
        );

        return addSecurityHeaders(NextResponse.json({
          success: false,
          message: 'Invalid username/email or password'
        }, { status: 401 }));
      }

      // Verify password with salt
      const hashedPassword = hashPassword(sanitizedPassword, user.salt || '');
      if (hashedPassword !== user.password) {
        logSecurityEvent(
          SecurityEventType.INVALID_AUTH_ATTEMPT,
          request,
          {
            reason: 'password_mismatch',
            userId: user._id.toString(),
            username: user.username
          },
          'medium'
        );

        return addSecurityHeaders(NextResponse.json({
          success: false,
          message: 'Invalid username/email or password'
        }, { status: 401 }));
      }

      // Log successful login
      logSecurityEvent(
        SecurityEventType.INVALID_AUTH_ATTEMPT, // This should be a new event type for successful login
        request,
        {
          reason: 'successful_login',
          userId: user._id.toString(),
          username: user.username,
          role: user.role
        },
        'low'
      );

      // Set secure cookie
      const response = NextResponse.json({ success: true });
      response.cookies.set(
        'auth',
        JSON.stringify({
          username: user.username,
          role: user.role,
          id: user._id.toString()
        }),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/',
          maxAge: 60 * 60 * 24 // 24 hours
        }
      );

      return addSecurityHeaders(response);
    } finally {
      await client.close();
    }
  } catch (err) {
    console.error("Login error:", err);

    logSecurityEvent(
      SecurityEventType.SUSPICIOUS_INPUT,
      request,
      {
        reason: 'login_error',
        error: err instanceof Error ? err.message : 'Unknown error'
      },
      'medium'
    );

    return addSecurityHeaders(NextResponse.json({
      success: false,
      message: 'Server error'
    }, { status: 500 }));
  }
}