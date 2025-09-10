import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

// Security event types
export enum SecurityEventType {
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  SUSPICIOUS_INPUT = 'SUSPICIOUS_INPUT',
  SQL_INJECTION_ATTEMPT = 'SQL_INJECTION_ATTEMPT',
  XSS_ATTEMPT = 'XSS_ATTEMPT',
  BRUTE_FORCE_ATTEMPT = 'BRUTE_FORCE_ATTEMPT',
  INVALID_AUTH_ATTEMPT = 'INVALID_AUTH_ATTEMPT',
  LARGE_PAYLOAD = 'LARGE_PAYLOAD',
  SUSPICIOUS_USER_AGENT = 'SUSPICIOUS_USER_AGENT',
  UNUSUAL_TRAFFIC_PATTERN = 'UNUSUAL_TRAFFIC_PATTERN'
}

export interface SecurityEvent {
  id: string;
  type: SecurityEventType;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
  endpoint: string;
  method: string;
  userId?: string;
  email?: string;
  details: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

// Rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// In-memory storage for security events (in production, use database)
const securityEvents: SecurityEvent[] = [];
const MAX_EVENTS_STORED = 1000;

// Email configuration
let emailTransporter: any = null;

function initializeEmailTransporter() {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpUser || !smtpPass) {
    console.warn('SMTP credentials not configured for security notifications');
    return false;
  }

  emailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  return true;
}

// Get security notification email addresses
function getSecurityEmails(): string[] {
  const emails = process.env.SECURITY_NOTIFICATION_EMAILS;
  if (!emails) return [];

  return emails.split(',').map(email => email.trim()).filter(email => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  });
}

// Log security event
export function logSecurityEvent(
  type: SecurityEventType,
  request: NextRequest,
  details: Record<string, any> = {},
  severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
): void {
  const event: SecurityEvent = {
    id: generateSecurityEventId(),
    type,
    timestamp: new Date(),
    ipAddress: request.headers.get('x-forwarded-for') ||
               request.headers.get('x-real-ip') ||
               'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    endpoint: request.nextUrl.pathname,
    method: request.method,
    details,
    severity
  };

  // Add to in-memory storage
  securityEvents.push(event);

  // Keep only recent events
  if (securityEvents.length > MAX_EVENTS_STORED) {
    securityEvents.splice(0, securityEvents.length - MAX_EVENTS_STORED);
  }

  // Log to console
  console.warn(`SECURITY EVENT [${severity.toUpperCase()}]: ${type}`, {
    id: event.id,
    ip: event.ipAddress,
    endpoint: event.endpoint,
    details: event.details
  });

  // Send immediate alert for high/critical severity
  if (severity === 'high' || severity === 'critical') {
    sendImmediateSecurityAlert(event);
  }

  // Send consolidated report if threshold reached
  checkAndSendConsolidatedReport();
}

// Generate unique security event ID
function generateSecurityEventId(): string {
  return `sec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Send immediate security alert for critical events
async function sendImmediateSecurityAlert(event: SecurityEvent): Promise<void> {
  if (!emailTransporter && !initializeEmailTransporter()) {
    return;
  }

  const securityEmails = getSecurityEmails();
  if (securityEmails.length === 0) {
    console.warn('No security notification emails configured');
    return;
  }

  const subject = `🚨 CRITICAL SECURITY ALERT: ${event.type}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #dc3545;">🚨 Critical Security Alert</h2>
      <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Event Details:</h3>
        <ul>
          <li><strong>Type:</strong> ${event.type}</li>
          <li><strong>Severity:</strong> ${event.severity.toUpperCase()}</li>
          <li><strong>Time:</strong> ${event.timestamp.toISOString()}</li>
          <li><strong>IP Address:</strong> ${event.ipAddress}</li>
          <li><strong>Endpoint:</strong> ${event.endpoint}</li>
          <li><strong>Method:</strong> ${event.method}</li>
          <li><strong>User Agent:</strong> ${event.userAgent}</li>
        </ul>

        <h3>Additional Details:</h3>
        <pre style="background: #e9ecef; padding: 10px; border-radius: 3px;">${JSON.stringify(event.details, null, 2)}</pre>
      </div>

      <p style="color: #6c757d; font-size: 12px;">
        This is an automated security notification from Central Perk Cafe System.
      </p>
    </div>
  `;

  try {
    await emailTransporter.sendMail({
      from: `"Central Perk Security" <${process.env.SMTP_USER}>`,
      to: securityEmails.join(', '),
      subject,
      html
    });

    console.log(`Security alert sent to ${securityEmails.length} recipients`);
  } catch (error) {
    console.error('Failed to send security alert:', error);
  }
}

// Check and send consolidated security report
async function checkAndSendConsolidatedReport(): Promise<void> {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  // Get events from the last hour
  const recentEvents = securityEvents.filter(event => event.timestamp > oneHourAgo);

  // Send report if we have significant activity
  const highSeverityCount = recentEvents.filter(e => e.severity === 'high' || e.severity === 'critical').length;
  const totalEvents = recentEvents.length;

  // Send report if: 10+ events in last hour OR 3+ high severity events
  if (totalEvents >= 10 || highSeverityCount >= 3) {
    await sendConsolidatedSecurityReport(recentEvents);
  }
}

// Send consolidated security report
async function sendConsolidatedSecurityReport(events: SecurityEvent[]): Promise<void> {
  if (!emailTransporter && !initializeEmailTransporter()) {
    return;
  }

  const securityEmails = getSecurityEmails();
  if (securityEmails.length === 0) {
    console.warn('No security notification emails configured');
    return;
  }

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  // Group events by type
  const eventsByType = events.reduce((acc, event) => {
    if (!acc[event.type]) {
      acc[event.type] = [];
    }
    acc[event.type].push(event);
    return acc;
  }, {} as Record<string, SecurityEvent[]>);

  // Group events by IP
  const eventsByIP = events.reduce((acc, event) => {
    if (!acc[event.ipAddress]) {
      acc[event.ipAddress] = [];
    }
    acc[event.ipAddress].push(event);
    return acc;
  }, {} as Record<string, SecurityEvent[]>);

  const subject = `🛡️ Security Report: ${events.length} Events Detected`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;">
      <h2 style="color: #007bff;">🛡️ Security Activity Report</h2>
      <p><strong>Report Period:</strong> ${oneHourAgo.toISOString()} - ${now.toISOString()}</p>
      <p><strong>Total Events:</strong> ${events.length}</p>

      <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Events by Type:</h3>
        <ul>
          ${Object.entries(eventsByType).map(([type, typeEvents]) =>
            `<li><strong>${type}:</strong> ${typeEvents.length} events</li>`
          ).join('')}
        </ul>
      </div>

      <div style="background: #fff3cd; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Top Suspicious IPs:</h3>
        <ul>
          ${Object.entries(eventsByIP)
            .sort(([,a], [,b]) => b.length - a.length)
            .slice(0, 10)
            .map(([ip, ipEvents]) =>
              `<li><strong>${ip}:</strong> ${ipEvents.length} events</li>`
            ).join('')}
        </ul>
      </div>

      <div style="background: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
        <h3>Recent Critical Events:</h3>
        ${events
          .filter(e => e.severity === 'high' || e.severity === 'critical')
          .slice(-5)
          .map(event => `
            <div style="border-left: 4px solid #dc3545; padding-left: 10px; margin: 10px 0;">
              <strong>${event.type}</strong> - ${event.timestamp.toISOString()}<br>
              <small>IP: ${event.ipAddress} | Endpoint: ${event.endpoint}</small>
            </div>
          `).join('')}
      </div>

      <p style="color: #6c757d; font-size: 12px;">
        This is an automated consolidated security report from Central Perk Cafe System.
      </p>
    </div>
  `;

  try {
    await emailTransporter.sendMail({
      from: `"Central Perk Security" <${process.env.SMTP_USER}>`,
      to: securityEmails.join(', '),
      subject,
      html
    });

    console.log(`Consolidated security report sent to ${securityEmails.length} recipients`);

    // Clear processed events to avoid duplicate reports
    const processedEventIds = events.map(e => e.id);
    const eventsToKeep = securityEvents.filter(e => !processedEventIds.includes(e.id));
    securityEvents.length = 0;
    securityEvents.push(...eventsToKeep);

  } catch (error) {
    console.error('Failed to send consolidated security report:', error);
  }
}

// Enhanced suspicious pattern detection
export function detectSuspiciousPatterns(text: string): SecurityEventType | null {
  const patterns = {
    [SecurityEventType.SQL_INJECTION_ATTEMPT]: [
      /\b(union|select|insert|update|delete|drop|create|alter|exec|execute)\b/i,
      /\b(script|javascript|vbscript|onload|onerror|onclick)\b/i,
      /\b(\.\.|\/etc|\/var|\/usr|\/home|\/root|\/windows|\/system32)\b/i,
      /('|(\\x27)|(\\x2D\\x2D)|(\\#)|(\%27)|(\%22)|(\%3D)|(\%2D\\x2D))/i,
      /\b(and|or)\s+\d+\s*=\s*\d+/i,
      /('|(\\x27)|(\\x2D\\x2D)|(\#)|(\%27)|(\%22)|(\%3D)|(\%2D\\x2D))/i
    ],
    [SecurityEventType.XSS_ATTEMPT]: [
      /<script[^>]*>.*?<\/script>/gi,
      /javascript:/gi,
      /vbscript:/gi,
      /onload\s*=/gi,
      /onerror\s*=/gi,
      /onclick\s*=/gi,
      /<iframe[^>]*>/gi,
      /<object[^>]*>/gi,
      /<embed[^>]*>/gi
    ]
  };

  for (const [eventType, regexes] of Object.entries(patterns)) {
    for (const regex of regexes) {
      if (regex.test(text)) {
        return eventType as SecurityEventType;
      }
    }
  }

  return null;
}

// Rate limit configuration
const RATE_LIMITS = {
  login: { maxRequests: 5, windowMs: 15 * 60 * 1000 }, // 5 attempts per 15 minutes
  otp: { maxRequests: 3, windowMs: 5 * 60 * 1000 }, // 3 OTP requests per 5 minutes
  api: { maxRequests: 100, windowMs: 15 * 60 * 1000 }, // 100 requests per 15 minutes
  default: { maxRequests: 50, windowMs: 15 * 60 * 1000 } // 50 requests per 15 minutes
};

export function checkRateLimit(
  identifier: string,
  type: keyof typeof RATE_LIMITS = 'default'
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const limit = RATE_LIMITS[type];
  const key = `${type}:${identifier}`;

  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    // First request or window expired
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + limit.windowMs
    });
    return { allowed: true, remaining: limit.maxRequests - 1, resetTime: now + limit.windowMs };
  }

  if (record.count >= limit.maxRequests) {
    return { allowed: false, remaining: 0, resetTime: record.resetTime };
  }

  record.count++;
  return { allowed: true, remaining: limit.maxRequests - record.count, resetTime: record.resetTime };
}

// Clean up expired rate limit records every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

// Input validation helpers
export const validators = {
  email: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 254;
  },

  password: (password: string): boolean => {
    return password.length >= 8 && password.length <= 128;
  },

  username: (username: string): boolean => {
    return /^[a-zA-Z0-9_-]{3,30}$/.test(username);
  },

  phone: (phone: string): boolean => {
    return /^\+?[\d\s\-\(\)]{10,15}$/.test(phone.replace(/\s/g, ''));
  },

  objectId: (id: string): boolean => {
    return /^[a-f\d]{24}$/i.test(id);
  },

  orderId: (id: any): boolean => {
    return typeof id === 'number' && id >= 1000 && id <= 9999;
  },

  status: (status: string): boolean => {
    const validStatuses = [
      'payment_verification_pending',
      'payment_verified',
      'preparing',
      'ready',
      'completed',
      'cancelled'
    ];
    return validStatuses.includes(status);
  },

  sanitizeString: (str: string, maxLength: number = 1000): string => {
    if (typeof str !== 'string') return '';
    return str.trim().substring(0, maxLength).replace(/[<>]/g, '');
  },

  sanitizeArray: (arr: any[], maxItems: number = 100): any[] => {
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, maxItems);
  }
};

// Request size limits
export const SIZE_LIMITS = {
  requestBody: 1024 * 1024, // 1MB
  fileUpload: 5 * 1024 * 1024, // 5MB
  arrayItems: 100,
  stringLength: 10000
};

// Security headers middleware
export function addSecurityHeaders(response: NextResponse) {
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // CORS headers
  response.headers.set('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGINS || 'http://localhost:3000');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  response.headers.set('Access-Control-Allow-Credentials', 'true');

  return response;
}
