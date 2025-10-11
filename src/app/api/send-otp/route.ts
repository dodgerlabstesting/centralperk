import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import {
  sanitizeInput,
  isValidEmail,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  detectInjectionPatterns,
  validatePayloadSize,
  generateSecureId
} from '@/lib/security';

// Global storage declaration for persistence across requests
declare global {
  var otpStorage: Map<string, { otp: string; email: string; expires: number; attempts: number }> | undefined;
  var otpCleanupInterval: NodeJS.Timeout | undefined;
}

// Use global storage to persist across requests in development
if (!global.otpStorage) {
  global.otpStorage = new Map();
}
const otpStorage = global.otpStorage;

// Clean up expired OTPs every 5 minutes
if (!global.otpCleanupInterval) {
  global.otpCleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [sessionId, data] of otpStorage.entries()) {
      if (data.expires < now) {
        otpStorage.delete(sessionId);
      }
    }
  }, 5 * 60 * 1000);
}

// Create rate limiters
const otpRateLimit = createRateLimiter(5, 15 * 60 * 1000); // 5 OTP requests per 15 minutes per IP
const otpEmailRateLimit = createRateLimiter(3, 60 * 60 * 1000); // 3 OTP requests per hour per email

export async function POST(req: NextRequest) {
  try {
    // Check payload size (max 10KB for OTP request)
    if (!validatePayloadSize(req, 10 * 1024)) {
      logSecurityEvent('OTP_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413 }
      ));
    }

    // Apply IP-based rate limiting
    const rateCheck = otpRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('OTP_IP_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 900000);
    }

    // Parse and sanitize request body
    const body = await req.json();
    const sanitizedBody = sanitizeInput(body);
    const { email } = sanitizedBody;

    // Comprehensive input validation
    if (!email || typeof email !== 'string') {
      logSecurityEvent('OTP_MISSING_EMAIL', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Email is required' },
        { status: 400 }
      ));
    }

    if (!isValidEmail(email)) {
      logSecurityEvent('OTP_INVALID_EMAIL', req, { email });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Please enter a valid email address' },
        { status: 400 }
      ));
    }

    if (email.length > 254) {
      logSecurityEvent('OTP_EMAIL_TOO_LONG', req, { email });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Email address is too long' },
        { status: 400 }
      ));
    }

    if (detectInjectionPatterns(email)) {
      logSecurityEvent('OTP_INJECTION_ATTEMPT', req, { email });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid characters in email address' },
        { status: 400 }
      ));
    }

    // Apply email-based rate limiting
    const emailKey = `email:${email.toLowerCase()}`;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const emailRateCheck = otpEmailRateLimit({ ...req, ip: emailKey } as any);
    if (!emailRateCheck.allowed) {
      logSecurityEvent('OTP_EMAIL_RATE_LIMIT_EXCEEDED', req, { email });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Too many OTP requests for this email. Please try again later.' },
        { status: 429 }
      ));
    }

    // Generate OTP on the server side
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Use environment variables for credentials
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (!smtpUser || !smtpPass) {
      return NextResponse.json({ success: false, message: 'SMTP credentials not set' }, { status: 500 });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const mailOptions = {
      from: `"Central Perk Cafe" <${smtpUser}>`,
      to: email,
      subject: 'Your Central Perk Cafe OTP',
      text: `Your OTP for Central Perk Cafe is: ${otp}`,
      html: `<p>Your OTP for <b>Central Perk Cafe</b> is: <b>${otp}</b></p>`,
    };

    await transporter.sendMail(mailOptions);

    // Generate a secure session ID
    const sessionId = generateSecureId();
    
    // Store OTP securely in server memory with expiration (5 minutes)
    otpStorage.set(sessionId, {
      otp: otp,
      email: email.toLowerCase().trim(),
      expires: Date.now() + (5 * 60 * 1000), // 5 minutes from now
      attempts: 0 // Track verification attempts
    });

    // Log successful OTP generation
    logSecurityEvent('OTP_GENERATED_SUCCESS', req, { 
      email: email.toLowerCase().trim(),
      sessionId: sessionId.substring(0, 8) + '...' // Log partial session ID for tracking
    });

    // Return only the session ID to the client
    return NextResponse.json({ 
      success: true, 
      sessionId: sessionId 
    });
  } catch (_err) {
    return NextResponse.json({ success: false, message: 'Failed to send OTP' }, { status: 500 });
  }
}
