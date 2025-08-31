import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const uri = 'mongodb+srv://dodgerlabs_db_user:LxLEwUufwULWqFXH@cluster0.vsyzm6m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const dbName = 'Central-Perk-Cafe';

export async function POST(req: Request) {
  try {
    const { id, status } = await req.json();
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    await db.collection('Orders').updateOne({ id }, { $set: { status } });
    await client.close();
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to update order status' });
  }
}
