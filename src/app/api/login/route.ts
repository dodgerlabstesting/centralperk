import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import crypto from 'crypto';

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

export async function POST(req: Request) {
  const { usernameOrEmail, password } = await req.json();
  const client = new MongoClient(uri!);

  try {
    await client.connect();
    const db = client.db(dbName);
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');

    const query = {
      $and: [
        { $or: [{ username: usernameOrEmail }, { email: usernameOrEmail }] },
        { password: hashedPassword }
      ]
    };

    const user = await db.collection('Employees').findOne(query); // Change this line

    if (!user) {
      console.log("No user found for credentials.");
      return NextResponse.json({ success: false, message: 'Invalid username/email or password' });
    }
    
    // Set a simple cookie
    const response = NextResponse.json({ success: true });
    response.cookies.set(
      'auth',
      JSON.stringify({ username: user.username, role: user.role }),
      { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 }
    );
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ success: false, message: 'Server error' });
  } finally {
    await client.close();
  }
}