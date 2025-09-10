import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';

const uri = process.env.MONGODB_URI || '';
const dbName = process.env.DB_NAME || '';

export async function GET(req: Request) {
  try {
    const client = new MongoClient(uri);
    await client.connect();
    const db = client.db(dbName);
    const result = await db.collection('Employees').findOne({ unique_purpose: "switch" });
    await client.close();
    return NextResponse.json({ success: true, status: result?.status });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to get menu status' });
  }
}

export async function POST(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const client = new MongoClient(uri);
  try {
    // Check if request has body
    const contentLength = req.headers.get('content-length');
    console.log('Content-Length:', contentLength);
    
    let requestData = {};
    
    // Only try to parse JSON if there's actual content
    if (contentLength && parseInt(contentLength) > 0) {
      try {
        requestData = await req.json();
        console.log('Request body parsed successfully:', requestData);
      } catch (parseError) {
        console.error('Failed to parse request body:', parseError);
        return NextResponse.json({ error: 'Invalid JSON in request body' }, { status: 400 });
      }
    }

    const { itemId, available } = requestData as { itemId?: string; available?: boolean };

    await client.connect();
    const db = client.db(dbName);

    // If itemId is provided, toggle individual menu item
    if (itemId) {
      console.log('Toggling individual item:', { itemId, available });

      if (typeof available !== 'boolean') {
        return NextResponse.json({ error: 'Invalid available status' }, { status: 400 });
      }

      const result = await db.collection('Menu').updateOne(
        { type: 'menu', 'items.id': itemId },
        { $set: { 'items.$.available': available } }
      );

      console.log('Item update result:', { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount });

      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      }

      return NextResponse.json({ success: true, message: 'Item status updated successfully' });
    } 
    // Otherwise, toggle overall menu status
    else {
      console.log('Toggling overall menu status');
      
      // Get current status
      const currentDoc = await db.collection('Employees').findOne({ unique_purpose: "switch" });
      console.log('Current document found:', currentDoc);
      
      const currentStatus = currentDoc?.status || 'closed';
      const newStatus = currentStatus === 'open' ? 'closed' : 'open';
      
      console.log('Status change:', { currentStatus, newStatus });
      
      // Update status
      const result = await db.collection('Employees').updateOne(
        { unique_purpose: "switch" },
        { $set: { status: newStatus } },
        { upsert: true }
      );

      console.log('Menu status update result:', { 
        newStatus, 
        matchedCount: result.matchedCount, 
        modifiedCount: result.modifiedCount,
        upsertedId: result.upsertedId 
      });

      // Verify the update worked
      const updatedDoc = await db.collection('Employees').findOne({ unique_purpose: "switch" });
      console.log('Updated document:', updatedDoc);

      return NextResponse.json({ success: true, status: newStatus });
    }

  } catch (error) {
    console.error('Toggle menu status error:', error);
    return NextResponse.json({ error: 'Failed to update menu status' }, { status: 500 });
  } finally {
    await client.close();
  }
}
