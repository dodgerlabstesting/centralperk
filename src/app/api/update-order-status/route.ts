import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import { logSecurityEvent, addSecurityHeaders } from '@/lib/security';
import { sendOrderReadyWhatsApp } from '@/lib/whatsapp';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

// Valid status transitions
const validStatuses = ['payment_verification_pending', 'pending', 'ready', 'delivered'];

export async function POST(req: NextRequest) {
  const authResult = await checkAuth('barista');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    const { id, status } = await req.json();

    // Validate status
    if (!validStatuses.includes(status)) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Invalid status' },
        { status: 400 }
      ));
    }

    await client.connect();
    const db = client.db(dbName);
    const ordersCollection = db.collection('Orders');
    
    // Check current order status
    const currentOrder = await ordersCollection.findOne({ id });
    
    if (!currentOrder) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      ));
    }

    // Prevent editing orders that are already delivered
    if (currentOrder.status === 'delivered') {
      logSecurityEvent('UPDATE_ORDER_DENIED_DELIVERED', req, { 
        orderId: id,
        attemptedStatus: status
      });
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Cannot edit delivered orders' },
        { status: 403 }
      ));
    }
    
    // Update order status
    const result = await ordersCollection.updateOne(
      { id },
      { $set: { status } }
    );

    if (result.matchedCount === 0) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      ));
    }

    // Send WhatsApp notification when order is marked as ready
    if (status === 'ready') {
      const whatsappResult = await sendOrderReadyWhatsApp({
        phoneNumber: currentOrder.phno,
        customerName: currentOrder.customerName,
        orderId: currentOrder.id,
        pickupLocation: 'Central Perk Cafe',
      });

      if (!whatsappResult.success) {
        console.error('Failed to send WhatsApp notification:', whatsappResult.error);
        // Log but don't fail the status update
        logSecurityEvent('WHATSAPP_NOTIFICATION_FAILED', req, { 
          orderId: id,
          error: whatsappResult.error
        });
      } else {
        logSecurityEvent('WHATSAPP_NOTIFICATION_SENT', req, { 
          orderId: id,
          phoneNumber: currentOrder.phno
        });
      }
    }

    // Log successful status update
    logSecurityEvent('UPDATE_ORDER_STATUS_SUCCESS', req, { 
      orderId: id,
      oldStatus: currentOrder.status,
      newStatus: status
    });

    return addSecurityHeaders(NextResponse.json({ 
      success: true,
      message: 'Order status updated successfully'
    }));
  } catch (error) {
    console.error('Error updating order status:', error);
    logSecurityEvent('UPDATE_ORDER_STATUS_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: 'Failed to update order' },
      { status: 500 }
    ));
  } finally {
    await client.close();
  }
}
