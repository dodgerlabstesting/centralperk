import { NextResponse } from 'next/server';
import { checkAuth } from '@/lib/auth-check';

export async function GET() {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.DB_NAME;
  return NextResponse.json({ uri, dbName });
}
