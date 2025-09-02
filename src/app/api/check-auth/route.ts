import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const cookie = req.headers.get('cookie');
  if (!cookie) return NextResponse.json({ success: false });
  const match = cookie.match(/auth=([^;]+)/);
  if (!match) return NextResponse.json({ success: false });
  try {
    const auth = JSON.parse(decodeURIComponent(match[1]));
    if (auth.username && (auth.role === 'admin' || auth.role === 'barista')) {
      return NextResponse.json({ success: true, role: auth.role });
    }
    return NextResponse.json({ success: false });
  } catch {
    return NextResponse.json({ success: false });
  }
}
