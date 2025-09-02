import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const uri = 'mongodb+srv://dodgerlabs_db_user:LxLEwUufwULWqFXH@cluster0.vsyzm6m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const dbName = 'Central-Perk-Cafe';

export async function GET() {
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
