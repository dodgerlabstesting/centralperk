import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';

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
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    const { itemId, available } = await req.json();
    await client.connect();
    const db = client.db(dbName);
    
    const result = await db.collection('Menu').updateOne(
      { type: 'menu', 'items.id': itemId },
      { $set: { 'items.$.available': available } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update item status' }, { status: 500 });
  } finally {
    await client.close();
  }
}
