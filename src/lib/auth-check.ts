import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { sanitizeInput } from '@/lib/security';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secure-jwt-secret-change-this-in-production-at-least-64-chars-long';

export async function checkAuth(requiredRole?: 'admin' | 'barista'): Promise<{ 
  success: boolean; 
  error?: string; 
  role?: string; 
  userId?: string;
  username?: string;
}> {
  try {
    const cookieStore = await cookies();
    const authCookie = cookieStore.get('auth');
    
    if (!authCookie || !authCookie.value) {
      return { success: false, error: 'Authentication required' };
    }

    // Verify JWT token instead of parsing plain JSON
    const decoded = jwt.verify(authCookie.value, JWT_SECRET) as any;
    
    if (!decoded || !decoded.role || !decoded.userId) {
      return { success: false, error: 'Invalid authentication token' };
    }

    // Check token expiration
    if (decoded.exp && Date.now() >= decoded.exp * 1000) {
      return { success: false, error: 'Authentication token expired' };
    }

    // Sanitize decoded data
    const sanitizedData = {
      userId: sanitizeInput(decoded.userId),
      role: sanitizeInput(decoded.role),
      username: sanitizeInput(decoded.username)
    };

    if (requiredRole && sanitizedData.role !== requiredRole) {
      return { success: false, error: 'Authorization failed' };
    }

    return { 
      success: true, 
      role: sanitizedData.role,
      userId: sanitizedData.userId,
      username: sanitizedData.username
    };
  } catch (error) {
    console.error('Failed to verify auth token:', error);
    return { success: false, error: 'Invalid authentication token' };
  }
}

export function createAuthToken(userId: string, role: string, username: string, expiresIn: string = '24h'): string {
  const payload = {
    userId: sanitizeInput(userId), 
    role: sanitizeInput(role),
    username: sanitizeInput(username),
    iat: Math.floor(Date.now() / 1000)
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn } as jwt.SignOptions);
}

export function createSecureCookie(token: string): string {
  const cookieOptions = [
    `auth=${token}`,
    'Path=/',
    'Max-Age=86400', // 24 hours
    'HttpOnly', // Prevent XSS access
    ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []), // HTTPS only in production
    'SameSite=Strict' // CSRF protection
  ];
  
  return cookieOptions.join('; ');
}
