import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/barista-management')) {
    const authSession = request.cookies.get('auth_session');
    const userRole = request.cookies.get('user_role');

    if (!authSession || userRole?.value !== 'admin') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: '/barista-management'
};
