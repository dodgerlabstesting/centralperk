import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { createAuthToken, createSecureCookie } from '@/lib/auth-check';
import { 
  sanitizeInput, 
  isValidEmail, 
  isValidUsername,
  createRateLimiter, 
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  detectInjectionPatterns,
  isSuspiciousRequest,
  validatePayloadSize
} from '@/lib/security';
import clientPromise, { SafeQuery, safeFindOne } from '@/lib/mongodb';

const loginRateLimit = createRateLimiter(5, 15 * 60 * 1000); // 5 attempts per 15 minutes
const globalRateLimit = createRateLimiter(20, 60 * 1000); // 20 requests per minute

export async function POST(req: NextRequest) {
  try {
    // Check payload size
    if (!validatePayloadSize(req, 1024)) { // 1KB limit
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413 }
      ));
    }

    // Global rate limiting
    const globalCheck = globalRateLimit(req);
    if (!globalCheck.allowed) {
      logSecurityEvent('RATE_LIMIT_EXCEEDED', req, { type: 'global' });
      return createRateLimitResponse(globalCheck.resetTime || Date.now() + 900000);
    }

    // Check for suspicious requests
    if (isSuspiciousRequest(req)) {
      logSecurityEvent('SUSPICIOUS_REQUEST', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request blocked' },
        { status: 403 }
      ));
    }

    const body = await req.json();
    // Debug: log raw incoming credentials (mask password) to verify client payload
    try {
      console.log('RAW LOGIN PAYLOAD:', { usernameOrEmail: body.usernameOrEmail, password: body.password ? '*****' : '' });
    } catch (e) {
      // ignore logging errors
    }
    const { usernameOrEmail, password } = body;
    const rawPassword = String(password || '');

    // Input validation
    if (!usernameOrEmail || !password) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Username/email and password are required' },
        { status: 400 }
      ));
    }

    if (typeof usernameOrEmail !== 'string' || typeof password !== 'string') {
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid input format' },
        { status: 400 }
      ));
    }

    // Validate username/email format BEFORE sanitization
    const isEmail = usernameOrEmail.includes('@');
    if (isEmail && !isValidEmail(usernameOrEmail)) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid email format' },
        { status: 400 }
      ));
    }
    
    if (!isEmail && !isValidUsername(usernameOrEmail)) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid username format' },
        { status: 400 }
      ));
    }

    // Sanitize only username/email (do NOT alter password characters)
    const sanitizedUsernameOrEmail = sanitizeInput(usernameOrEmail);

    // Check for injection patterns on sanitized username only
    if (detectInjectionPatterns(sanitizedUsernameOrEmail)) {
      logSecurityEvent('INJECTION_ATTEMPT', req, { field: 'login_credentials' });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid characters detected' },
        { status: 400 }
      ));
    }

    // Login-specific rate limiting
    const loginCheck = loginRateLimit(req);
    if (!loginCheck.allowed) {
      logSecurityEvent('LOGIN_RATE_LIMIT_EXCEEDED', req, { usernameOrEmail: sanitizedUsernameOrEmail });
      return createRateLimitResponse(loginCheck.resetTime || Date.now() + 900000);
    }

    const client = await clientPromise;
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');

    // Create safe query using sanitized input
  // For emails we must preserve dots (.) — sanitize only dangerous chars like '$'
  let searchKey = sanitizedUsernameOrEmail;
    if (isEmail) {
      // Use the raw input for email search but normalize: trim, lowercase, remove only $ chars and cap length
      searchKey = String(usernameOrEmail).trim().toLowerCase().replace(/\$/g, '').substring(0, 254);
    }

    // Build a raw $or query intentionally (do NOT re-sanitize the value here because
    // sanitizeInput strips dots which would break email lookups). We already normalized
    // and removed only dangerous characters from searchKey above.
    const query = {
      $or: [
        { username: searchKey.toLowerCase() },
        { email: searchKey.toLowerCase() }
      ]
    };

    const result = await safeFindOne(db.collection('Employees'), query, {
      projection: { username: 1, email: 1, password: 1, role: 1, _id: 1, isActive: 1 }
    });

    // Check if query was successful and user exists
    if (!result.success || !result.data) {
      logSecurityEvent('FAILED_LOGIN_ATTEMPT', req, { 
        usernameOrEmail: sanitizedUsernameOrEmail, 
        reason: result.error || 'user_not_found' 
      });
      // Use same response time to prevent user enumeration
      await new Promise(resolve => setTimeout(resolve, 100));
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid username/email or password' },
        { status: 401 }
      ));
    }

    const user = result.data;

    // Check if user is active
    if (user.isActive === false) {
      logSecurityEvent('INACTIVE_USER_LOGIN_ATTEMPT', req, { usernameOrEmail: sanitizedUsernameOrEmail });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Account is deactivated' },
        { status: 401 }
      ));
    }

    // Log username and encrypted entered password (do NOT log plaintext password)
    const encryptedEnteredPassword = await bcrypt.hash(rawPassword, 10);
    console.log('Login attempt details:', {
      username: sanitizedUsernameOrEmail,
      encryptedEnteredPassword: encryptedEnteredPassword,
      storedHash: user.password
    });

  // Verify password - support both bcrypt and legacy SHA-256 hex stored hashes
  console.log('Comparing passwords (method detection) - storedHash:', user.password);
    let isValidPassword = false;
    const storedHash = String(user.password || '');

    try {
      if (storedHash.startsWith('$2')) {
        // bcrypt hash
        isValidPassword = await bcrypt.compare(rawPassword, storedHash);
      } else if (/^[a-f0-9]{64}$/i.test(storedHash)) {
        // SHA-256 hex
        const hashed = crypto.createHash('sha256').update(rawPassword).digest('hex');
        const a = Buffer.from(hashed, 'hex');
        const b = Buffer.from(storedHash.toLowerCase(), 'hex');
        if (a.length === b.length) {
          isValidPassword = crypto.timingSafeEqual(a, b);
        } else {
          isValidPassword = false;
        }
      } else {
        // Fallback try bcrypt compare
        isValidPassword = await bcrypt.compare(rawPassword, storedHash);
      }
    } catch (err) {
      console.error('Password verification error:', err);
      isValidPassword = false;
    }
    
    if (!isValidPassword) {
      logSecurityEvent('FAILED_LOGIN_ATTEMPT', req, { usernameOrEmail: sanitizedUsernameOrEmail, reason: 'invalid_password' });
      // Use same response time to prevent timing attacks
      await new Promise(resolve => setTimeout(resolve, 100));
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid username/email or password' },
        { status: 401 }
      ));
    }

    // Create JWT token
    const token = createAuthToken(user._id.toString(), user.role, user.username, '24h');
    
    // Log successful login
    logSecurityEvent('SUCCESSFUL_LOGIN', req, { 
      username: user.username, 
      role: user.role,
      userId: user._id.toString()
    });

    // Set secure cookie
    const response = addSecurityHeaders(NextResponse.json({ 
      success: true,
      user: {
        username: user.username,
        role: user.role
      }
    }));
    
    const secureCookie = createSecureCookie(token);
    response.headers.set('Set-Cookie', secureCookie);
    
    return response;

  } catch (error) {
    console.error('Login error:', error);
    logSecurityEvent('LOGIN_ERROR', req, { error: error instanceof Error ? error.message : 'Unknown error' });
    
    return addSecurityHeaders(NextResponse.json(
      { success: false, message: 'Server error' },
      { status: 500 }
    ));
  }
}