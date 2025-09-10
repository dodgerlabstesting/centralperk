import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

export async function POST(req: Request) {
  const authResult = await checkAuth('barista');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    const { id, status } = await req.json();
    await client.connect();
    const db = client.db(dbName);
    
    const result = await db.collection('Orders').updateOne(
      { id },
      { $set: { status } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  } finally {
    await client.close();
  }
}
