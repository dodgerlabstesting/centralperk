import { NextRequest, NextResponse } from 'next/server';
import {
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  validatePayloadSize
} from '@/lib/security';
import { checkAuth } from '@/lib/auth-check';

// Create rate limiter for auth checks - 30 requests per minute per IP
const authCheckRateLimit = createRateLimiter(30, 60 * 1000);

export async function GET(req: NextRequest) {
  try {
    // Check payload size (should be minimal for GET requests)
    if (!validatePayloadSize(req, 1024)) {
      logSecurityEvent('AUTH_CHECK_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request too large' },
        { status: 413 }
      ));
    }

    // Apply rate limiting
    const rateCheck = authCheckRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('AUTH_CHECK_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 60000);
    }

    // Use the secure checkAuth function instead of manual cookie parsing
    const authResult = await checkAuth();
    
    if (authResult.success && authResult.role && authResult.userId) {
      // Log successful auth check
      logSecurityEvent('AUTH_CHECK_SUCCESS', req, { 
        userId: authResult.userId,
        role: authResult.role,
        username: authResult.username 
      });
      
      return addSecurityHeaders(NextResponse.json({
        success: true,
        role: authResult.role,
        userId: authResult.userId,
        username: authResult.username
      }));
    } else {
      // Log failed auth check
      logSecurityEvent('AUTH_CHECK_FAILED', req, { 
        reason: authResult.error || 'Unknown auth failure' 
      });
      
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Authentication failed' },
        { status: 401 }
      ));
    }

  } catch (error) {
    console.error('Error in check-auth API:', error);
    
    // Log security incident for unexpected errors
    logSecurityEvent('AUTH_CHECK_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    // Return generic error message to prevent information disclosure
    return addSecurityHeaders(NextResponse.json(
      { success: false, message: 'An unexpected error occurred' },
      { status: 500 }
    ));
  }
}
