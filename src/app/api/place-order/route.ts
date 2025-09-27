import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';

export async function POST(req: Request) {
  try {
    // Check authentication directly in this route
    // const authResult = await checkAuth('admin');
    // if (!authResult.success) {
    //   return NextResponse.json({ error: authResult.error }, { status: 401 });
    // }

    // Get MongoDB credentials directly from environment variables
    const uri = process.env.MONGODB_URI;
    const dbName = process.env.DB_NAME;

    // Validate that we have the required credentials
    if (!uri || !dbName) {
      console.error('Missing MongoDB credentials in environment variables');
      return NextResponse.json({ success: false, message: 'Database configuration error' });
    }

    const order = await req.json();

    // ... rest of your existing code remains the same
    const customerName = order.customerName || '';
    const phno = order.phno || '';
    const email = order.email || '';

    const kolkataDateObj = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    );
    const kolkataTime = kolkataDateObj.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const year = kolkataDateObj.getFullYear();
    const month = String(kolkataDateObj.getMonth() + 1).padStart(2, '0');
    const day = String(kolkataDateObj.getDate()).padStart(2, '0');
    const kolkataDate = `${year}-${month}-${day}`;

    order.id = order.id || Math.floor(1000 + Math.random() * 9000);
    order.status = 'payment_verification_pending';
    order.time = kolkataTime;
    order.date = kolkataDate;
    order.customerName = customerName;
    order.phno = phno;
    order.email = email;
    // Generate a unique id (could use nanoid or similar in real apps)
    const orderId = order.id || Math.floor(1000 + Math.random() * 9000);
    
    // Create sanitized order object
    const sanitizedOrder = {
      id: orderId,
      status: 'payment_verification_pending',
      time: kolkataTime,
      date: kolkataDate,
      customerName,
      phno,
      email,
      items: order.items, // Validate items structure
      total: order.total,
      createdAt: new Date()
    };

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    const result = await db.collection('Orders').insertOne(sanitizedOrder);
    await client.close();
    console.log("place order", result);
    
    return NextResponse.json({ success: true, insertedId: result.insertedId, id: order.id });
  } catch (err) {
    console.error('Error placing order:', err);
    return NextResponse.json({ success: false, message: 'Failed to place order' });
  }
}