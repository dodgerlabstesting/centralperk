import { NextRequest, NextResponse } from 'next/server';
import getClient from '@/lib/mongodb';
import { addSecurityHeaders, logSecurityEvent } from '@/lib/security';

/**
 * One-time migration to fix createdAt field for existing orders
 * Converts the time and date strings to a proper Date object
 */
export async function POST(req: NextRequest) {
  try {
    const client = await getClient();
    const db = client.db(process.env.DB_NAME || 'CentralPerkCafe');
    const ordersCollection = db.collection('Orders');

    // Find all orders where createdAt is not a valid Date
    const ordersToFix = await ordersCollection
      .find({
        $or: [
          { createdAt: { $exists: false } },
          { createdAt: {} },
          { createdAt: null },
        ],
      })
      .toArray();

    console.log(`[Migration] Found ${ordersToFix.length} orders to fix`);

    let fixed = 0;
    let failed = 0;

    for (const order of ordersToFix) {
      try {
        // Parse the time and date strings to create a proper Date
        // Format: time: "10/6/2025, 12:46:46 AM", date: "2025-10-05"
        let createdAt: Date;

        if (order.time && order.date) {
          // Try to parse from time string which has full timestamp
          const timeStr = order.time; // e.g., "10/6/2025, 12:46:46 AM"
          createdAt = new Date(timeStr);

          // Validate the date
          if (isNaN(createdAt.getTime())) {
            // Fallback: use date field + midnight
            createdAt = new Date(order.date + 'T00:00:00Z');
          }
        } else if (order.date) {
          // Only date available, use midnight
          createdAt = new Date(order.date + 'T00:00:00Z');
        } else {
          // No date info, use current time (best guess)
          createdAt = new Date();
        }

        // Update the order with proper createdAt
        await ordersCollection.updateOne(
          { _id: order._id },
          { $set: { createdAt } }
        );

        fixed++;
        console.log(`[Migration] Fixed order ${order.id}: ${createdAt.toISOString()}`);
      } catch (error) {
        failed++;
        console.error(`[Migration] Failed to fix order ${order.id}:`, error);
      }
    }

    const result = {
      success: true,
      message: 'Migration completed',
      total: ordersToFix.length,
      fixed,
      failed,
    };

    console.log('[Migration] Results:', result);
    logSecurityEvent('MIGRATION_CREATEDAF_FIX', req, result);

    return addSecurityHeaders(NextResponse.json(result));
  } catch (error) {
    console.error('Error in migration:', error);
    return addSecurityHeaders(
      NextResponse.json(
        {
          success: false,
          message: 'Migration failed',
          error: error instanceof Error ? error.message : String(error),
        },
        { status: 500 }
      )
    );
  }
}
