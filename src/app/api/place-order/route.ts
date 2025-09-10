import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME;

// Simple validation functions
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function sanitizeString(str: string, maxLength = 200): string {
  return str.trim().slice(0, maxLength);
}

export async function POST(req: Request) {
  try {
    // Basic security validation
    if (!uri || !dbName) {
      console.error('Missing database configuration');
      return NextResponse.json({ 
        success: false, 
        message: 'Server configuration error' 
      }, { status: 500 });
    }

    const order = await req.json();

    // Validate and sanitize input data
    const customerName = sanitizeString(order.customerName || '');
    const phno = sanitizeString(order.phno || '');
    const email = sanitizeString(order.email || '');

    // Basic validation
    if (!customerName || customerName.length < 2) {
      return NextResponse.json({ 
        success: false, 
        message: 'Customer name is required and must be at least 2 characters' 
      }, { status: 400 });
    }

    if (!phno || phno.length < 10) {
      return NextResponse.json({ 
        success: false, 
        message: 'Valid phone number is required' 
      }, { status: 400 });
    }

    if (!email || !isValidEmail(email)) {
      return NextResponse.json({ 
        success: false, 
        message: 'Valid email address is required' 
      }, { status: 400 });
    }

    if (!order.items || !Array.isArray(order.items) || order.items.length === 0) {
      return NextResponse.json({ 
        success: false, 
        message: 'Order must contain at least one item' 
      }, { status: 400 });
    }

    // Generate timestamp and date in Kolkata timezone
    const kolkataDateObj = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })
    );
    const kolkataTime = kolkataDateObj.toLocaleString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    // Format date as YYYY-MM-DD
    const year = kolkataDateObj.getFullYear();
    const month = String(kolkataDateObj.getMonth() + 1).padStart(2, '0');
    const day = String(kolkataDateObj.getDate()).padStart(2, '0');
    const kolkataDate = `${year}-${month}-${day}`;

    // Generate a unique id (could use nanoid or similar in real apps)
    const orderId = order.id || Math.floor(1000 + Math.random() * 9000);
    
    // Create sanitized order object
    const sanitizedOrder = {
      id: orderId,
      status: 'payment_verification_pending',
      time: kolkataTime,
      date: kolkataDate,
      customerName,
      phno,
      email,
      items: order.items, // Validate items structure
      total: order.total,
      createdAt: new Date()
    };

    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    const result = await db.collection('Orders').insertOne(sanitizedOrder);
    await client.close();

    // Return the generated order.id for Bill ID
    return NextResponse.json({ 
      success: true, 
      insertedId: result.insertedId, 
      id: orderId 
    });
  } catch (err) {
    console.error('Place order error:', err);

    return NextResponse.json({ 
      success: false, 
      message: 'Failed to place order' 
    }, { status: 500 });
  }
}
