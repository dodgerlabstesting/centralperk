import { NextRequest, NextResponse } from 'next/server';
import clientPromise, { safeFindOne, safeUpdateOne, safeInsertOne } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import {
  sanitizeInput,
  createRateLimiter,
  createRateLimitResponse,
  addSecurityHeaders,
  logSecurityEvent,
  detectInjectionPatterns,
  validatePayloadSize,
  generateSecureId
} from '@/lib/security';

const DB_NAME = process.env.DB_NAME;
const COLLECTION_NAME = 'Menu';

// Create rate limiters for different operations
const menuGetRateLimit = createRateLimiter(100, 60 * 1000); // 100 requests per minute for GET
const menuUpdateRateLimit = createRateLimiter(20, 60 * 1000); // 20 updates per minute for POST/PUT


interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number; // Keep as number
  category: string;
  image: string;
  available: boolean;
  tags: string[];
  foodType?: 'veg' | 'non-veg' | 'egg'; // Food type indicator
}


interface MenuCategory {
  id: string;
  name: string;
  icon: string;
  emoji: string;
}


interface MenuDocument {
  _id?: ObjectId;
  type: 'menu';
  items: MenuItem[];
  categories: MenuCategory[];
}


export async function GET(req: NextRequest) {
  try {
    // Check payload size (minimal for GET requests)
    if (!validatePayloadSize(req, 1024)) {
      logSecurityEvent('MENU_GET_PAYLOAD_TOO_LARGE', req);
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Request too large' },
        { status: 413 }
      ));
    }

    // Apply rate limiting
    const rateCheck = menuGetRateLimit(req);
    if (!rateCheck.allowed) {
      logSecurityEvent('MENU_GET_RATE_LIMIT_EXCEEDED', req);
      return createRateLimitResponse(rateCheck.resetTime || Date.now() + 60000);
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const menuCollection = db.collection<MenuDocument>(COLLECTION_NAME);
    
    // Use safe find operation
    const result = await safeFindOne(menuCollection, { type: 'menu' });
    
    if (!result.success) {
      console.error('Failed to retrieve menu:', result.error);
      logSecurityEvent('MENU_GET_DATABASE_ERROR', req, { error: result.error });
      return addSecurityHeaders(NextResponse.json(
        { success: false, message: 'Failed to load menu' },
        { status: 500 }
      ));
    }
    
    if (!result.data) {
      // Return empty menu if no data found
      return addSecurityHeaders(NextResponse.json({ 
        success: true,
        items: [], 
        categories: [] 
      }));
    }
    
    const { _id, type, ...menuData } = result.data;
    
    // Log successful menu retrieval
    logSecurityEvent('MENU_GET_SUCCESS', req, { 
      itemCount: menuData.items?.length || 0,
      categoryCount: menuData.categories?.length || 0
    });
    
    return addSecurityHeaders(NextResponse.json({
      success: true,
      ...menuData
    }));
  } catch (error) {
    console.error('GET Error:', error);
    
    // Log security incident for unexpected errors
    logSecurityEvent('MENU_GET_UNEXPECTED_ERROR', req, { 
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
    
    return addSecurityHeaders(NextResponse.json(
      { success: false, message: 'An unexpected error occurred' },
      { status: 500 }
    ));
  }
}


export async function POST(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  try {
    const updates = await req.json();
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection<MenuDocument>(COLLECTION_NAME);
    
    let menuDoc = await collection.findOne({ type: 'menu' });
    
    if (!menuDoc) {
      const newMenuDoc: MenuDocument = { type: 'menu', items: [], categories: [] };
      await collection.insertOne(newMenuDoc);
    }


    if (updates.type === 'item') {
      const newItem = {
        ...updates.data,
        price: Number(updates.data.price)
      } as MenuItem;
      
      await collection.updateOne(
        { type: 'menu' },
        { $push: { items: newItem } } as any
      );
      
      return NextResponse.json({ success: true, data: newItem });
    }
    else if (updates.type === 'category') {
      const newCategory = updates.data as MenuCategory;
      
      await collection.updateOne(
        { type: 'menu' },
        { $push: { categories: newCategory } } as any
      );
      
      return NextResponse.json({ success: true, data: newCategory });
    }


    return NextResponse.json({ error: 'Invalid request type' }, { status: 400 });
  } catch (error) {
    console.error('POST Error:', error);
    return NextResponse.json({ error: 'Failed to create item/category' }, { status: 500 });
  }
}


export async function PUT(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  try {
    const updates = await req.json();
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection<MenuDocument>(COLLECTION_NAME);


    if (updates.type === 'item') {
      const updatedItem = {
        ...updates.data,
        price: Number(updates.data.price)
      } as MenuItem;
      
      const result = await collection.updateOne(
        { type: 'menu', 'items.id': updatedItem.id },
        { $set: { 'items.$': updatedItem } } as any
      );
      
      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Item not found' }, { status: 404 });
      }
      
      return NextResponse.json({ success: true, data: updatedItem });
    }
    else if (updates.type === 'categories') {
      await collection.updateOne(
        { type: 'menu' },
        { $set: { categories: updates.data } } as any
      );
      
      return NextResponse.json({ success: true });
    }
    else {
      const { _id, ...menuData } = updates;
      await collection.replaceOne(
        { type: 'menu' },
        { type: 'menu', ...menuData },
        { upsert: true }
      );
      
      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error('PUT Error:', error);
    return NextResponse.json({ error: 'Failed to update menu' }, { status: 500 });
  }
}


export async function DELETE(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }


  try {
    const { type, id } = await req.json();
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection<MenuDocument>(COLLECTION_NAME);


    if (type === 'item') {
      const result = await collection.updateOne(
        { type: 'menu' },
        { $pull: { items: { id: id } } } as any
      );
      
      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Menu not found' }, { status: 404 });
      }
    } else if (type === 'category') {
      const result = await collection.updateOne(
        { type: 'menu' },
        { $pull: { categories: { id: id } } } as any
      );
      
      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Menu not found' }, { status: 404 });
      }
    }


    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE Error:', error);
    return NextResponse.json({ error: 'Failed to delete item/category' }, { status: 500 });
  }
}
