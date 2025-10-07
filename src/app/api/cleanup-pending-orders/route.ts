import { NextRequest, NextResponse } from 'next/server';
import getClient from '@/lib/mongodb';
import {
  addSecurityHeaders,
  logSecurityEvent,
  createRateLimiter,
  createRateLimitResponse,
} from '@/lib/security';

// Rate limit: 20 cleanup requests per hour per IP
const cleanupRateLimit = createRateLimiter(20, 60 * 60 * 1000);

export async function POST(req: NextRequest) {
  try {
    // Apply rate limiting
    const rateCheck = cleanupRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('CLEANUP_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 3600000);
    }

    // Connect to MongoDB
    const client = await getClient();
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const ordersCollection = db.collection('Orders');

    // Calculate the cutoff time (1 hour ago)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    console.log('[Cleanup] Starting cleanup process');
    console.log('[Cleanup] Current time:', new Date().toISOString());
    console.log('[Cleanup] Cutoff time (1 hour ago):', oneHourAgo.toISOString());

    // Find orders with payment_verification_pending status
    // We need to handle two cases:
    // 1. New orders with proper createdAt Date field
    // 2. Old orders where createdAt might be invalid - use time field as fallback
    const pendingOrders = await ordersCollection
      .find({ status: 'payment_verification_pending' })
      .toArray();

    console.log('[Cleanup] Found', pendingOrders.length, 'pending orders total');

    // Filter orders that are older than 1 hour
    const ordersToDelete = pendingOrders.filter(order => {
      // Try to get a valid date from createdAt
      let orderDate: Date | null = null;

      if (order.createdAt instanceof Date && !isNaN(order.createdAt.getTime())) {
        orderDate = order.createdAt;
      } else if (order.time) {
        // Fallback to parsing the time string (e.g., "10/6/2025, 12:46:46 AM")
        orderDate = new Date(order.time);
      } else if (order.date) {
        // Last resort: use date field
        orderDate = new Date(order.date);
      }

      if (!orderDate || isNaN(orderDate.getTime())) {
        console.log(`[Cleanup] Warning: Could not parse date for order ${order.id}`);
        return false;
      }

      const isExpired = orderDate < oneHourAgo;
      if (isExpired) {
        console.log(`[Cleanup] Order ${order.id} is expired (created: ${orderDate.toISOString()})`);
      }
      return isExpired;
    });

    console.log('[Cleanup] Found', ordersToDelete.length, 'orders to delete');

    if (ordersToDelete.length === 0) {
      return addSecurityHeaders(
        NextResponse.json({
          success: true,
          message: 'Cleanup completed',
          deletedCount: 0,
          cutoffTime: oneHourAgo.toISOString(),
        })
      );
    }

    // Delete the expired orders
    const idsToDelete = ordersToDelete.map(order => order._id);
    const deleteResult = await ordersCollection.deleteMany({
      _id: { $in: idsToDelete },
    });

    const deletedCount = deleteResult.deletedCount || 0;

    if (deletedCount > 0) {
      logSecurityEvent('CLEANUP_ORDERS_DELETED', req, {
        deletedCount,
        cutoffTime: oneHourAgo.toISOString(),
      });
      console.log(`[Cleanup] Deleted ${deletedCount} expired payment_verification_pending orders`);
    }

    return addSecurityHeaders(
      NextResponse.json({
        success: true,
        message: 'Cleanup completed',
        deletedCount,
        cutoffTime: oneHourAgo.toISOString(),
      })
    );
  } catch (error) {
    console.error('Error in cleanup-pending-orders API:', error);
    logSecurityEvent('CLEANUP_UNEXPECTED_ERROR', req, {
      error: error instanceof Error ? error.message : String(error),
    });
    return addSecurityHeaders(
      NextResponse.json(
        { success: false, message: 'Internal server error' },
        { status: 500 }
      )
    );
  }
}
