import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

export async function GET(request: NextRequest) {
  try {
    // Get auth cookie
    const authCookie = request.cookies.get('customerAuth');
    
    if (!authCookie) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Verify JWT token
    try {
      const decoded = jwt.verify(authCookie.value, JWT_SECRET) as {
        userName: string;
        userPhno: string;
        uid: string;
        exp: number;
      };

      // Check if token is expired
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        return NextResponse.json(
          { success: false, message: 'Session expired' },
          { status: 401 }
        );
      }

      // Return user data
      return NextResponse.json({
        success: true,
        user: {
          userName: decoded.userName,
          userPhno: decoded.userPhno,
          uid: decoded.uid,
        },
      });
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Error checking customer auth:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}
