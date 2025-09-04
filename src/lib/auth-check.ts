import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function checkAuth(requiredRole?: 'admin' | 'barista'): Promise<{ success: boolean; error?: string; role?: string }> {
  const cookieStore = await cookies(); // This is the key change, awaiting the cookies() function
  const authCookie = cookieStore.get('auth');

  if (!authCookie) {
    return { success: false, error: 'Authentication required' };
  }

  try {
    const user = JSON.parse(authCookie.value);
    
    if (!user || !user.role) {
      return { success: false, error: 'Invalid authentication token' };
    }

    if (requiredRole && user.role !== requiredRole) {
      return { success: false, error: 'Authorization failed' };
    }
    
    return { success: true, role: user.role };

  } catch (error) {
    console.error('Failed to parse auth cookie:', error);
    return { success: false, error: 'Invalid authentication token' };
  }
}
