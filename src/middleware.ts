import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { addSecurityHeaders, logSecurityEvent, SecurityEventType, detectSuspiciousPatterns } from '@/lib/security';

export function middleware(request: NextRequest) {
  // Clone the response
  const response = NextResponse.next();

  // Add security headers to all responses
  addSecurityHeaders(response);

  // Get request details for security monitoring
  const url = request.nextUrl;
  const userAgent = request.headers.get('user-agent') || '';
  const contentLength = parseInt(request.headers.get('content-length') || '0');
  const clientIP = request.headers.get('x-forwarded-for') ||
                  request.headers.get('x-real-ip') ||
                  'unknown';

  // Check for suspicious patterns in URL and user agent
  const suspiciousPatterns = [
    /\b(sql|union|select|insert|update|delete|drop|create|alter|exec|execute)\b/i,
    /\b(script|javascript|vbscript|onload|onerror|onclick)\b/i,
    /\b(\.\.|\/etc|\/var|\/usr|\/home|\/root|\/windows|\/system32)\b/i,
    /('|(\\x27)|(\\x2D\\x2D)|(\\#)|(\%27)|(\%22)|(\%3D)|(\%2D\\x2D))/i
  ];

  let detectedSuspiciousActivity = false;
  let suspiciousDetails: any = {};

  // Check URL for suspicious patterns
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(url.pathname) || pattern.test(url.search)) {
      detectedSuspiciousActivity = true;
      suspiciousDetails.urlPattern = pattern.source;
      suspiciousDetails.detectedIn = 'url';
      break;
    }
  }

  // Check user agent for suspicious patterns
  if (!detectedSuspiciousActivity) {
    for (const pattern of suspiciousPatterns) {
      if (pattern.test(userAgent)) {
        detectedSuspiciousActivity = true;
        suspiciousDetails.userAgentPattern = pattern.source;
        suspiciousDetails.detectedIn = 'userAgent';
        break;
      }
    }
  }

  // Check for unusual user agents
  const suspiciousUserAgents = [
    /^$/i,  // Empty user agent
    /^python/i,
    /^curl/i,
    /^wget/i,
    /^sqlmap/i,
    /^nikto/i,
    /^dirbuster/i,
    /^gobuster/i,
    /^burpsuite/i,
    /^owasp/i,
    /^acunetix/i,
    /^nessus/i
  ];

  for (const uaPattern of suspiciousUserAgents) {
    if (uaPattern.test(userAgent)) {
      detectedSuspiciousActivity = true;
      suspiciousDetails.suspiciousUserAgent = userAgent;
      suspiciousDetails.uaPattern = uaPattern.source;
      break;
    }
  }

  // Check for large payloads
  if (contentLength > 1024 * 1024) { // 1MB
    logSecurityEvent(
      SecurityEventType.LARGE_PAYLOAD,
      request,
      {
        contentLength,
        maxAllowed: 1024 * 1024,
        endpoint: url.pathname
      },
      'medium'
    );
  }

  // Log suspicious activities
  if (detectedSuspiciousActivity) {
    const eventType = detectSuspiciousPatterns(url.pathname + url.search + userAgent) ||
                     SecurityEventType.SUSPICIOUS_USER_AGENT;

    logSecurityEvent(
      eventType,
      request,
      {
        ...suspiciousDetails,
        fullUrl: url.href,
        userAgent,
        contentLength,
        method: request.method,
        headers: Object.fromEntries(request.headers.entries())
      },
      eventType === SecurityEventType.SQL_INJECTION_ATTEMPT ? 'high' : 'medium'
    );
  }

  // Prevent access to sensitive environment files
  if (url.pathname.startsWith('/api/') &&
      (url.pathname.includes('.env') ||
       url.pathname.includes('config') ||
       url.pathname.includes('credentials'))) {
    logSecurityEvent(
      SecurityEventType.SUSPICIOUS_INPUT,
      request,
      {
        attemptedAccess: url.pathname,
        blocked: true
      },
      'high'
    );

    return new NextResponse('Forbidden', { status: 403 });
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
