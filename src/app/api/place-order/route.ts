import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

export async function POST(req: Request) {
  try {
    // Get MongoDB credentials from internal API route
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    const credsRes = await fetch(`${baseUrl}/api/get-mongo-creds`);
    const creds = await credsRes.json();
    const uri = creds.uri;
    const dbName = creds.dbName;

    const order = await req.json();

    // Ensure customerName, phno, and email are present
    const customerName = order.customerName || '';
    const phno = order.phno || '';
    const email = order.email || '';

    // Generate timestamp and date in Kolkata timezone
    const kolkataDateObj = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    );
    const kolkataTime = kolkataDateObj.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    // Format date as YYYY-MM-DD
    const year = kolkataDateObj.getFullYear();
    const month = String(kolkataDateObj.getMonth() + 1).padStart(2, '0');
    const day = String(kolkataDateObj.getDate()).padStart(2, '0');
    const kolkataDate = `${year}-${month}-${day}`;

    // Generate a unique id (could use nanoid or similar in real apps)
    order.id = order.id || Math.floor(1000 + Math.random() * 9000);
    order.status = 'payment_verification_pending';
    order.time = kolkataTime;
    order.date = kolkataDate;
    order.customerName = customerName;
    order.phno = phno;
    order.email = email;

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    const result = await db.collection('Orders').insertOne(order);
    await client.close();

    // Return the generated order.id for Bill ID
    return NextResponse.json({ success: true, insertedId: result.insertedId, id: order.id });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to place order' });
  }
}
