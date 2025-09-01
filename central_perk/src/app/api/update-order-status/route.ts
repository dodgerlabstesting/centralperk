import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import admin from '@/lib/firebaseAdmin';

const uri = 'mongodb+srv://dodgerlabs_db_user:LxLEwUufwULWqFXH@cluster0.vsyzm6m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const dbName = 'Central-Perk-Cafe';

// ...existing code...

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
        await admin.messaging().send({
          token: order.fcmToken,
          notification: {
            title: 'Order Ready!',
            body: 'Your order is ready! Please pick it up at Central Perk.',
          },
        });
        console.log('FCM notification sent to', order.fcmToken);
      } catch (err) {
        console.error('FCM notification error:', err);
        await client.close();
        return NextResponse.json({ success: false, message: 'FCM notification error', error: err });
      }
    }

    await client.close();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to update order status' });
  }
}
