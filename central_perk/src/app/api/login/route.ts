import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import crypto from 'crypto';

const uri = 'mongodb+srv://dodgerlabs_db_user:LxLEwUufwULWqFXH@cluster0.vsyzm6m.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

export async function POST(req: Request) {
  const { usernameOrEmail, password } = await req.json();
  const client = new MongoClient(uri);
  try {
    await client.connect();

    // Debug: list databases
    const adminDb = client.db().admin();
    const dbs = await adminDb.listDatabases();
    console.log("Available databases:", dbs.databases.map(db => db.name));

    // Try to find the correct database
    const dbName = 'Central-Perk-Cafe'; // Change this to your actual database name if needed
    const db = client.db(dbName);

    // Debug: list collections
    const collections = await db.listCollections().toArray();
    console.log("Collections in DB:", dbName, collections.map(c => c.name));

    // Hash the password using SHA-256
    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex');
    console.log("Login attempt:", { usernameOrEmail, password, hashedPassword });

    // Log the query for debugging
    const query = {
      $and: [
        { $or: [{ username: usernameOrEmail }, { email: usernameOrEmail }] },
        { password: hashedPassword }
      ]
    };
    console.log("MongoDB query:", JSON.stringify(query, null, 2));

    const user = await db.collection('Employees').findOne(query);
    console.log("MongoDB user result:", user);

    if (!user) {
      console.log("No user found for credentials.");
      return NextResponse.json({ success: false, message: 'Invalid username/email or password' });
    }
    // Set a simple cookie for session (for demo, not secure for production)
    const response = NextResponse.json({ success: true });
    response.cookies.set(
      'auth',
      JSON.stringify({ username: user.username, role: user.role }),
      { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 } // 1 day
    );
    console.log("Login successful for:", user.username, "role:", user.role);
    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ success: false, message: 'Server error' });
  } finally {
    await client.close();
  }
}
