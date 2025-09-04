// src/app/api/barista-management/route.ts
import { NextResponse } from 'next/server';
import { MongoClient, ObjectId } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import crypto from 'crypto';

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

export async function GET() {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri!);
  try {
    await client.connect();
    const db = client.db(dbName);
    const baristas = await db.collection('Employees')
      .find({ role: 'barista' })
      .project({ password: 0 }) // Don't return passwords
      .toArray();
    
    return NextResponse.json({ baristas });
  } catch (error) {
    console.error('Failed to fetch baristas:', error);
    return NextResponse.json({ error: 'Failed to fetch baristas' }, { status: 500 });
  } finally {
    await client.close();
  }
}

// src/app/api/barista-management/route.ts
export async function POST(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri!);
  try {
    const body = await req.json();
    console.log('Received request body:', body); // Debug log
    
    const { username, email, password, phno } = body;
    
    // Enhanced validation with specific error messages
    if (!username || !username.trim()) {
      console.log('Username validation failed:', username);
      return NextResponse.json({ error: 'Username is required' }, { status: 400 });
    }
    
    if (!email || !email.trim()) {
      console.log('Email validation failed:', email);
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }
    
    if (!password || !password.trim()) {
      console.log('Password validation failed:', password);
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }
    
    if (!phno || !phno.trim()) {
      console.log('Phone number validation failed:', phno);
      return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    if (password.length < 6) {
      console.log('Password length validation failed:', password.length);
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    }
    
    await client.connect();
    const db = client.db(dbName);
    
    // Check if username or email already exists
    const existing = await db.collection('Employees').findOne({
      $or: [{ username: username.trim() }, { email: email.trim() }]
    });

    if (existing) {
      return NextResponse.json({ 
        error: 'Username or email already exists' 
      }, { status: 400 });
    }

    // Hash password
    const hashedPassword = crypto.createHash('sha256').update(password.trim()).digest('hex');

    // Create new barista account
    const result = await db.collection('Employees').insertOne({
      username: username.trim(),
      email: email.trim(),
      password: hashedPassword,
      phno: phno.trim(),
      role: 'barista',
      createdAt: new Date()
    });

    console.log('Successfully created barista:', result.insertedId);
    return NextResponse.json({ success: true, userId: result.insertedId });
  } catch (error) {
    console.error('Failed to create barista:', error);
    return NextResponse.json({ 
      error: 'Failed to create barista account' 
    }, { status: 500 });
  } finally {
    await client.close();
  }
}

export async function DELETE(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri!);
  try {
    const { baristaId } = await req.json();
    
    if (!baristaId) {
      return NextResponse.json({ error: 'Barista ID is required' }, { status: 400 });
    }
    
    await client.connect();
    const db = client.db(dbName);
    
    const result = await db.collection('Employees').deleteOne({
      _id: new ObjectId(baristaId),
      role: 'barista' // Safety check
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Barista not found' }, { status: 404 });
    }

    // Always return JSON, even for successful deletes
    return NextResponse.json({ 
      success: true, 
      message: 'Barista deleted successfully' 
    });
    
  } catch (error) {
    console.error('Failed to delete barista:', error);
    return NextResponse.json({ 
      error: 'Failed to delete barista account' 
    }, { status: 500 });
  } finally {
    await client.close();
  }
}
