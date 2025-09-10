import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { randomBytes } from 'crypto';
import { checkRateLimit, validators, addSecurityHeaders } from '@/lib/security';

// Global storage declaration for persistence across requests
declare global {
  var otpStorage: Map<string, { otp: string; email: string; expires: number }> | undefined;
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

export async function POST(req: Request) {
  try {
    // Rate limiting for OTP requests
    const clientIP = req.headers.get('x-forwarded-for') ||
                    req.headers.get('x-real-ip') ||
                    'unknown';
    const rateLimit = checkRateLimit(clientIP, 'otp');

    if (!rateLimit.allowed) {
      const response = NextResponse.json({
        success: false,
        message: 'Too many OTP requests. Please try again later.',
        retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
      }, { status: 429 });
      response.headers.set('Retry-After', Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString());
      return addSecurityHeaders(response);
    }

    const { email } = await req.json();

    // Input validation
    if (!email || typeof email !== 'string') {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Valid email is required'
      }, { status: 400 }));
    }

    const sanitizedEmail = validators.sanitizeString(email, 254);
    if (!validators.email(sanitizedEmail)) {
      return addSecurityHeaders(NextResponse.json({
        success: false,
        message: 'Invalid email format'
      }, { status: 400 }));
    }

    // Generate secure OTP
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
      to: sanitizedEmail,
      subject: 'Your Central Perk Cafe OTP',
      text: `Your OTP for Central Perk Cafe is: ${otp}`,
      html: `<p>Your OTP for <b>Central Perk Cafe</b> is: <b>${otp}</b></p>`,
    };

    await transporter.sendMail(mailOptions);

    // Generate a secure session ID
    const sessionId = randomBytes(32).toString('hex');

    // Store OTP securely in server memory with expiration (5 minutes)
    otpStorage.set(sessionId, {
      otp: otp,
      email: sanitizedEmail,
      expires: Date.now() + (5 * 60 * 1000) // 5 minutes from now
    });

    // Return only the session ID to the client
    const response = NextResponse.json({
      success: true,
      sessionId: sessionId
    });

    return addSecurityHeaders(response);
  } catch (err) {
    console.error('Send OTP error:', err);
    return addSecurityHeaders(NextResponse.json({
      success: false,
      message: 'Failed to send OTP'
    }, { status: 500 }));
  }
}
