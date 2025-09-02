import { NextResponse } from 'next/server';

export async function GET() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME;
  return NextResponse.json({ uri, dbName });
}
