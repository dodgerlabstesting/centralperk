import { NextRequest, NextResponse } from 'next/server';
import getClient from '@/lib/mongodb';
import { addSecurityHeaders } from '@/lib/security';

export async function GET(_req: NextRequest) {
  try {
    // Connect to MongoDB
    const client = await getClient();
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const ordersCollection = db.collection('Orders');

    // Get all payment_verification_pending orders
    const pendingOrders = await ordersCollection
      .find({ status: 'payment_verification_pending' })
      .limit(5)
      .toArray();

    const now = new Date();
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const debugInfo = {
      currentTime: now.toISOString(),
      currentTimeMs: now.getTime(),
      cutoffTime: oneHourAgo.toISOString(),
      cutoffTimeMs: oneHourAgo.getTime(),
      totalPendingOrders: pendingOrders.length,
      sampleOrders: pendingOrders.map(order => ({
        id: order.id,
        status: order.status,
        createdAt: order.createdAt,
        createdAtType: typeof order.createdAt,
        createdAtIsDate: order.createdAt instanceof Date,
        createdAtMs: order.createdAt ? new Date(order.createdAt).getTime() : null,
        isOlderThanOneHour: order.createdAt ? new Date(order.createdAt) < oneHourAgo : null,
        time: order.time,
        date: order.date,
      })),
    };

    return addSecurityHeaders(
      NextResponse.json({
        success: true,
        debug: debugInfo,
      })
    );
  } catch (error) {
    console.error('Error in debug-cleanup API:', error);
    return addSecurityHeaders(
      NextResponse.json(
        { 
          success: false, 
          message: 'Internal server error',
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 }
      )
    );
  }
}
