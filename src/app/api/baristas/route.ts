import admin from '@/lib/firebaseAdmin';
import { NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import crypto from 'crypto';

// Send FCM notification to user
async function sendOrderReadyNotification(fcmToken: string) {
  try {
    // Check if Firebase is properly initialized with credentials
    if (!admin || !admin.apps.length || !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      console.log('Firebase not properly configured for messaging');
      return false;
    }
    
    await admin.messaging().send({
      token: fcmToken,
      notification: {
        title: 'Order Ready!',
        body: 'Your order is ready! Please pick it up at Central Perk.',
      },
    });
    return true;
  } catch (err) {
    console.error('FCM notification error:', err);
    return false;
  }
}

// Helper function to hash password
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const uri = process.env.MONGODB_URI || '';
const dbName = 'Central-Perk-Cafe';  // Use exact database name

export async function GET() {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db(dbName);
    console.log('Fetching baristas from Employees collection...');
    const users = await db.collection('Employees')
      .find({ role: 'barista' })
      .project({
        username: 1,
        email: 1,
        phno: 1,
        role: 1
      })
      .toArray();
    return NextResponse.json({ users });
  } catch (err) {
    console.error('Error fetching baristas:', err);
    return NextResponse.json({ users: [] });
  } finally {
    await client.close();
  }
}

export async function POST(request: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    const { username, password, email, phno } = await request.json();
    await client.connect();
    const db = client.db(dbName);
    
    const hashedPassword = hashPassword(password);
    
    const result = await db.collection('Employees').insertOne({
      username,
      email,
      phno,
      password: hashedPassword, // In production, this should be hashed
      role: 'barista'
    });

    return NextResponse.json({ 
      success: true, 
      userId: result.insertedId 
    });
  } catch (err) {
    console.error('Error creating barista:', err);
    return NextResponse.json(
      { error: 'Failed to create barista' },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
