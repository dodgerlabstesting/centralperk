import { NextRequest, NextResponse } from 'next/server';

// Rate limiting store for API routes
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export function createRateLimiter(maxRequests = 100, windowMs = 15 * 60 * 1000) {
  return (req: NextRequest) => {
    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown';
    const key = `${ip}-${req.nextUrl.pathname}`;
    const now = Date.now();
    
    if (!rateLimitStore.has(key)) {
      rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
      return { allowed: true, remaining: maxRequests - 1 };
    }
    
    const record = rateLimitStore.get(key)!;
    
    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
      return { allowed: true, remaining: maxRequests - 1 };
    }
    
    if (record.count >= maxRequests) {
      return { allowed: false, remaining: 0, resetTime: record.resetTime };
    }
    
    record.count++;
    return { allowed: true, remaining: maxRequests - record.count };
  };
}

// Input sanitization functions
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sanitizeInput(input: any): any {
  if (typeof input === 'string') {
    // Remove potential NoSQL injection patterns
    return input
      .replace(/[\$\.]/g, '') // Remove $ and . characters used in MongoDB operators
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .replace(/on\w+\s*=/gi, '') // Remove event handlers
      .trim()
      .substring(0, 1000); // Limit length
  }
  
  // Preserve Date objects as-is (don't sanitize them)
  if (input instanceof Date) {
    return input;
  }
  
  if (Array.isArray(input)) {
    return input.slice(0, 100).map(item => sanitizeInput(item)); // Limit array size
  }
  
  if (typeof input === 'object' && input !== null) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sanitized: Record<string, any> = {};
    let keyCount = 0;
    for (const [key, value] of Object.entries(input)) {
      if (keyCount >= 50) break; // Limit object size
      // Sanitize keys and values
      const cleanKey = key.replace(/[\$\.]/g, '').substring(0, 50);
      if (cleanKey && !cleanKey.startsWith('__')) { // Prevent prototype pollution
        sanitized[cleanKey] = sanitizeInput(value);
        keyCount++;
      }
    }
    return sanitized;
  }
  
  return input;
}

// Validation functions
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email) && email.length <= 254;
}

export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[6-9]\d{9}$/; // Indian mobile number format
  return phoneRegex.test(phone);
}

export function isValidUsername(username: string): boolean {
  const usernameRegex = /^[a-zA-Z0-9_-]{3,50}$/;
  return usernameRegex.test(username);
}

// Password strength validation
export function isStrongPassword(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  
  if (!/(?=.*[a-z])/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  
  if (!/(?=.*[A-Z])/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/(?=.*\d)/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  
  if (!/(?=.*[@$!%*?&])/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character (@$!%*?&)' };
  }
  
  return { valid: true };
}

// Security headers helper
export function addSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  return response;
}

// Generate secure random ID
export function generateSecureId(prefix?: string): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 12);
  const extraRandom = crypto.getRandomValues(new Uint8Array(4))
    .reduce((acc, byte) => acc + byte.toString(36), '');
  
  const id = `${timestamp}${randomPart}${extraRandom}`;
  return prefix ? `${prefix}_${id}` : id;
}

// SQL/NoSQL injection detection
export function detectInjectionPatterns(input: string): boolean {
  const patterns = [
    /(\$where|\$ne|\$gt|\$lt|\$in|\$nin|\$regex)/i, // MongoDB operators
    /(union\s+select|select\s+\*|drop\s+table|insert\s+into|delete\s+from)/i, // SQL injection
    /(<script|javascript:|vbscript:|onload|onerror|onclick)/i, // XSS patterns
    /(eval\s*\(|setTimeout\s*\(|setInterval\s*\()/i, // Code injection
  ];
  
  return patterns.some(pattern => pattern.test(input));
}

// Rate limit response helper
export function createRateLimitResponse(resetTime: number): NextResponse {
  return NextResponse.json(
    { error: 'Too many requests. Please try again later.' },
    { 
      status: 429,
      headers: {
        'Retry-After': Math.ceil((resetTime - Date.now()) / 1000).toString(),
        'X-RateLimit-Limit': '100',
        'X-RateLimit-Remaining': '0'
      }
    }
  );
}

// Validate request payload size
export function validatePayloadSize(req: NextRequest, maxSize: number = 1024 * 1024): boolean {
  const contentLength = req.headers.get('content-length');
  if (contentLength) {
    const size = parseInt(contentLength, 10);
    return size <= maxSize;
  }
  return true;
}

// Check for suspicious request patterns
export function isSuspiciousRequest(req: NextRequest): boolean {
  const userAgent = req.headers.get('user-agent') || '';
  // const referer = req.headers.get('referer') || ''; // Currently unused
  
  // Check for suspicious user agents
  const suspiciousAgents = [
    'sqlmap', 'nikto', 'burpsuite', 'nessus', 'acunetix', 'w3af', 'havij',
    'masscan', 'nmap', 'zap', 'wpscan', 'dirbuster', 'gobuster'
  ];
  
  if (suspiciousAgents.some(agent => userAgent.toLowerCase().includes(agent))) {
    return true;
  }
  
  // Check for empty user agent (suspicious)
  if (!userAgent || userAgent.length < 10) {
    return true;
  }
  
  // Check for suspicious request patterns in URL
  const url = req.url.toLowerCase();
  const suspiciousPatterns = [
    'admin', 'config', 'backup', 'test', 'debug', 'staging',
    '.env', '.git', '.htaccess', 'wp-admin', 'phpmyadmin'
  ];
  
  if (suspiciousPatterns.some(pattern => url.includes(pattern))) {
    return true;
  }
  
  return false;
}

// Log security events
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function logSecurityEvent(type: string, req: NextRequest, details: Record<string, any> = {}) {
  // Event logging - currently just console.log, can be extended to external services
  const _event = {
    timestamp: new Date().toISOString(),
    type,
    ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
    userAgent: req.headers.get('user-agent') || 'unknown',
    url: req.url,
    method: req.method,
    details
  };
  
}