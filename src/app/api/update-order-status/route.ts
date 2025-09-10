import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import { checkRateLimit, validators, addSecurityHeaders } from '@/lib/security';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

export async function POST(req: Request) {
  const authResult = await checkAuth('barista');
  if (!authResult.success) {
    return addSecurityHeaders(NextResponse.json({ error: authResult.error }, { status: 401 }));
  }

  try {
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') ||
                    req.headers.get('x-real-ip') ||
                    'unknown';
    const rateLimit = checkRateLimit(clientIP, 'api');

    if (!rateLimit.allowed) {
      const response = NextResponse.json({
        error: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
      }, { status: 429 });
      response.headers.set('Retry-After', Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString());
      return addSecurityHeaders(response);
    }

    const { id, status } = await req.json();

    // Input validation and sanitization
    if (!id || !status) {
      return addSecurityHeaders(NextResponse.json({
        error: 'Order ID and status are required'
      }, { status: 400 }));
    }

    if (typeof id !== 'number' || !validators.orderId(id)) {
      return addSecurityHeaders(NextResponse.json({
        error: 'Invalid order ID format'
      }, { status: 400 }));
    }

    if (typeof status !== 'string' || !validators.status(status)) {
      return addSecurityHeaders(NextResponse.json({
        error: 'Invalid status value'
      }, { status: 400 }));
    }

    const client = new MongoClient(uri);
    try {
      await client.connect();
      const db = client.db(dbName);

      // Secure query - prevent NoSQL injection by using validated inputs
      const result = await db.collection('Orders').updateOne(
        { id: id }, // Use validated number directly
        {
          $set: {
            status: status,
            updatedAt: new Date(),
            updatedBy: authResult.role
          }
        }
      );

      if (result.matchedCount === 0) {
        return addSecurityHeaders(NextResponse.json({
          error: 'Order not found'
        }, { status: 404 }));
      }

      const response = NextResponse.json({
        success: true,
        message: 'Order status updated successfully'
      });

      return addSecurityHeaders(response);
    } finally {
      await client.close();
    }
  } catch (error) {
    console.error('Failed to update order status:', error);
    return addSecurityHeaders(NextResponse.json({
      error: 'Failed to update order status'
    }, { status: 500 }));
  }
}
