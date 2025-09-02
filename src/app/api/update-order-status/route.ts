import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import admin from '@/lib/firebaseAdmin';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';
export async function POST(req: Request) {
  try {
    const { id, status } = await req.json();
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);

    // Find the order to get the phone number
    const order = await db.collection('Orders').findOne({ id });

    await db.collection('Orders').updateOne({ id }, { $set: { status } });

    // Send FCM push notification if status is 'ready'
    if (status === 'ready' && order && order.fcmToken) {
      try {
        // Check if Firebase is properly initialized with credentials
        if (admin && admin.apps.length && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
          await admin.messaging().send({
            token: order.fcmToken,
            notification: {
              title: 'Order Ready!',
              body: 'Your order is ready! Please pick it up at Central Perk.',
            },
          });
          console.log('FCM notification sent to', order.fcmToken);
        } else {
          console.log('Firebase not properly configured for messaging');
        }
      } catch (err) {
        console.error('FCM notification error:', err);
        // Don't fail the entire request if FCM fails
        console.log('Continuing without FCM notification');
      }
    }

    await client.close();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to update order status' });
  }
}
