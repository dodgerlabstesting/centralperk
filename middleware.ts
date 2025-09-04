// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const authCookie = request.cookies.get('auth');
  const loginUrl = new URL('/login', request.url);
  
  // If there's no auth cookie, redirect immediately to login
  if (!authCookie) {
    console.log('No auth cookie found, redirecting to login');
    return NextResponse.redirect(loginUrl);
  }

  try {
    const user = JSON.parse(authCookie.value);
    
    // Check for admin-only routes
    if (request.nextUrl.pathname.startsWith('/barista-management') || 
        request.nextUrl.pathname.startsWith('/menu-editor')) {
      if (user.role !== 'admin') {
        console.log(`User role ${user.role} not authorized for ${request.nextUrl.pathname}`);
        return NextResponse.redirect(loginUrl);
      }
    }
    
    // Check for barista-only routes
    if (request.nextUrl.pathname.startsWith('/barista-dashboard')) {
      if (user.role !== 'barista' && user.role !== 'admin') {
        console.log(`User role ${user.role} not authorized for barista dashboard`);
        return NextResponse.redirect(loginUrl);
      }
    }
    
    // Continue to the requested page if authorized
    return NextResponse.next();
  } catch (error) {
    console.error('Failed to parse auth cookie:', error);
    return NextResponse.redirect(loginUrl);
  }
}

// Specify which routes the middleware should apply to
export const config = {
  matcher: [
    '/barista-management/:path*',
    '/dashboard/:path*', 
    '/menu-editor/:path*',
    '/barista-dashboard/:path*'
  ],
};
