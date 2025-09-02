import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

export async function GET(req: Request) {
  try {
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    const result = await db.collection('Employees').findOne({ unique_purpose: "switch" });
    await client.close();
    return NextResponse.json({ success: true, status: result?.status });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to get menu status' });
  }
}

export async function POST(req: Request) {
  try {
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    
    const currentStatus = await db.collection('Employees').findOne({ unique_purpose: "switch" });
    const newStatus = currentStatus?.status === 'open' ? 'closed' : 'open';
    
    await db.collection('Employees').updateOne(
      { unique_purpose: "switch" },
      { $set: { status: newStatus } }
    );
    
    await client.close();
    return NextResponse.json({ success: true, status: newStatus });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to toggle menu status' });
  }
}
