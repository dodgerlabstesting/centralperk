import { NextRequest, NextResponse } from 'next/server';
import {
  sanitizeInput,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  validatePayloadSize,
  detectInjectionPatterns
} from '@/lib/security';

// Import the same storage from send-otp (in production, use shared storage like Redis)
declare global {
  var otpStorage: Map<string, { otp: string; email: string; expires: number; attempts: number }> | undefined;
  var otpCleanupInterval: NodeJS.Timeout | undefined;
}

// Use global storage to persist across requests in development
if (!global.otpStorage) {
  global.otpStorage = new Map();
}
const otpStorage = global.otpStorage;

// Create rate limiter for OTP verification - 10 attempts per 15 minutes per IP
const otpVerifyRateLimit = createRateLimiter(10, 15 * 60 * 1000);

export async function POST(req: NextRequest) {
  try {
    // Check payload size (max 10KB for OTP verification)
    if (!validatePayloadSize(req, 10 * 1024)) {
      logSecurityEvent('OTP_VERIFY_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request payload too large' },
        { status: 413 }
      ));
    }

    // Apply rate limiting
    const rateCheck = otpVerifyRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('OTP_VERIFY_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 900000);
    }

    // Parse and sanitize request body
    const body = await req.json();
    const sanitizedBody = sanitizeInput(body);
    const { otp, sessionId } = sanitizedBody;

    // Input validation
    if (!otp || typeof otp !== 'string') {
      logSecurityEvent('OTP_VERIFY_MISSING_OTP', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'OTP is required' },
        { status: 400 }
      ));
    }

    if (!sessionId || typeof sessionId !== 'string') {
      logSecurityEvent('OTP_VERIFY_MISSING_SESSION', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Session ID is required' },
        { status: 400 }
      ));
    }

    // Validate OTP format (6 digits)
    if (!/^\d{6}$/.test(otp)) {
      logSecurityEvent('OTP_VERIFY_INVALID_FORMAT', req, { otp: 'REDACTED' });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid OTP format' },
        { status: 400 }
      ));
    }

    // Check for injection patterns
    if (detectInjectionPatterns(sessionId)) {
      logSecurityEvent('OTP_VERIFY_INJECTION_ATTEMPT', req, { sessionId: 'REDACTED' });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Invalid session format' },
        { status: 400 }
      ));
    }

    const storedData = otpStorage.get(sessionId);

    if (!storedData) {
      logSecurityEvent('OTP_VERIFY_SESSION_NOT_FOUND', req, { 
        sessionId: sessionId.substring(0, 8) + '...' 
      });
      return addSecurityHeaders(NextResponse.json({ 
        success: false, 
        message: 'Session not found or expired. Please request a new OTP.' 
      }, { status: 400 }));
    }

    // Check if OTP has expired
    if (Date.now() > storedData.expires) {
      otpStorage.delete(sessionId);
      logSecurityEvent('OTP_VERIFY_EXPIRED', req, { 
        email: storedData.email,
        sessionId: sessionId.substring(0, 8) + '...'
      });
      return addSecurityHeaders(NextResponse.json({ 
        success: false, 
        message: 'OTP expired. Please request a new OTP.' 
      }, { status: 400 }));
    }

    // Check attempt limits (max 3 attempts per OTP)
    if (storedData.attempts >= 3) {
      otpStorage.delete(sessionId);
      logSecurityEvent('OTP_VERIFY_MAX_ATTEMPTS_EXCEEDED', req, { 
        email: storedData.email,
        attempts: storedData.attempts,
        sessionId: sessionId.substring(0, 8) + '...'
      });
      return addSecurityHeaders(NextResponse.json({ 
        success: false, 
        message: 'Maximum verification attempts exceeded. Please request a new OTP.' 
      }, { status: 400 }));
    }

    // Increment attempts 
    storedData.attempts++;

    if (otp !== storedData.otp) {
      logSecurityEvent('OTP_VERIFY_INVALID_CODE', req, { 
        email: storedData.email,
        attempts: storedData.attempts,
        sessionId: sessionId.substring(0, 8) + '...'
      });
      
      // Don't delete session yet, allow more attempts
      const remainingAttempts = 3 - storedData.attempts;
      return addSecurityHeaders(NextResponse.json({ 
        success: false, 
        message: `Invalid OTP. ${remainingAttempts} attempt(s) remaining.`
      }, { status: 400 }));
    }

    // OTP is valid, clear the session and return success
    const verifiedEmail = storedData.email;
    otpStorage.delete(sessionId);
    
    logSecurityEvent('OTP_VERIFY_SUCCESS', req, { 
      email: verifiedEmail,
      sessionId: sessionId.substring(0, 8) + '...'
    });
    
    return addSecurityHeaders(NextResponse.json({ 
      success: true, 
      message: 'OTP verified successfully',
      email: verifiedEmail
    }));

  } catch (error) {
    console.error('Error in verify-otp API:', error);
    
    // Log security incident for unexpected errors
    logSecurityEvent('OTP_VERIFY_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    return addSecurityHeaders(NextResponse.json({ 
      success: false, 
      message: 'An unexpected error occurred. Please try again.' 
    }, { status: 500 }));
  }
}
