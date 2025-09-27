import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

export async function GET() {
  // const authResult = await checkAuth('admin');
  // if (!authResult.success) {
  //   return NextResponse.json({ error: authResult.error }, { status: 401 });
  // }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    const orders = await db.collection('Orders')
      .find({})
      .sort({ date: -1, time: -1 })
      .toArray();
    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json({ orders: [] });
  } finally {
    await client.close();
  }
}
