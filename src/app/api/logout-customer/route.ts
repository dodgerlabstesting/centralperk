import { NextRequest, NextResponse } from 'next/server';
import { addSecurityHeaders, logSecurityEvent } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    logSecurityEvent('CUSTOMER_LOGOUT', request);

    // Create response
    const response = NextResponse.json({
      success: true,
      message: 'Logged out successfully',
    });

    // Clear the customerAuth cookie
    response.cookies.set('customerAuth', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // Expire immediately
      path: '/',
    });

    return addSecurityHeaders(response);
  } catch (error) {
    console.error('Error in logout-customer API:', error);
    
    logSecurityEvent('CUSTOMER_LOGOUT_ERROR', request, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });

    return addSecurityHeaders(NextResponse.json({ 
      success: false, 
      message: 'An error occurred during logout' 
    }, { status: 500 }));
  }
}
