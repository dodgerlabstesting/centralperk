import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import { logSecurityEvent, addSecurityHeaders } from '@/lib/security';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

export async function DELETE(req: NextRequest) {
  const authResult = await checkAuth('barista');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    const { id } = await req.json();

    if (!id) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Order ID is required' },
        { status: 400 }
      ));
    }

    await client.connect();
    const db = client.db(dbName);
    const ordersCollection = db.collection('Orders');

    // First, check if the order exists and its status
    const order = await ordersCollection.findOne({ id });

    if (!order) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      ));
    }

    // Prevent deletion of delivered orders
    if (order.status === 'delivered') {
      logSecurityEvent('DELETE_ORDER_DENIED_DELIVERED', req, { orderId: id });
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Cannot delete delivered orders' },
        { status: 403 }
      ));
    }

    // Delete the order
    const result = await ordersCollection.deleteOne({ id });

    if (result.deletedCount === 0) {
      return addSecurityHeaders(NextResponse.json(
        { success: false, error: 'Failed to delete order' },
        { status: 500 }
      ));
    }

    // Log successful deletion
    logSecurityEvent('DELETE_ORDER_SUCCESS', req, { 
      orderId: id,
      status: order.status,
      customerName: order.customerName
    });

    return addSecurityHeaders(NextResponse.json({ 
      success: true,
      message: 'Order deleted successfully'
    }));
  } catch (error) {
    console.error('Error deleting order:', error);
    logSecurityEvent('DELETE_ORDER_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    return addSecurityHeaders(NextResponse.json(
      { success: false, error: 'Failed to delete order' },
      { status: 500 }
    ));
  } finally {
    await client.close();
  }
}
