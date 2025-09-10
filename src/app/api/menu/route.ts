import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { checkAuth } from '@/lib/auth-check';
import { checkRateLimit, validators, addSecurityHeaders, SIZE_LIMITS } from '@/lib/security';


const DB_NAME = process.env.DB_NAME;
const COLLECTION_NAME = 'Menu';


interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number; // Keep as number
  category: string;
  image: string;
  available: boolean;
  tags: string[];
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


export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    
    const menuDoc = await db.collection<MenuDocument>(COLLECTION_NAME).findOne({ type: 'menu' });
    
    if (!menuDoc) {
      return NextResponse.json({ items: [], categories: [] });
    }
    
    const { _id, type, ...menuData } = menuDoc;
    return NextResponse.json(menuData);
  } catch (error) {
    console.error('GET Error:', error);
    return NextResponse.json({ error: 'Failed to load menu' }, { status: 500 });
  }
}


export async function POST(req: Request) {
  const authResult = await checkAuth('admin');
  if (!authResult.success) {
    return addSecurityHeaders(NextResponse.json({ error: authResult.error }, { status: 401 }));
  }

  try {
    // Rate limiting
    const clientIP = req.headers.get('x-forwarded-for') ||
                    req.headers.get('x-real-ip') ||
                    'unknown';
    const rateLimit = checkRateLimit(clientIP, 'api');

    if (!rateLimit.allowed) {
      const response = NextResponse.json({
        error: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
      }, { status: 429 });
      response.headers.set('Retry-After', Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString());
      return addSecurityHeaders(response);
    }

    const updates = await req.json();

    // Input validation
    if (!updates || typeof updates !== 'object') {
      return addSecurityHeaders(NextResponse.json({
        error: 'Invalid request data'
      }, { status: 400 }));
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection<MenuDocument>(COLLECTION_NAME);

    let menuDoc = await collection.findOne({ type: 'menu' });

    if (!menuDoc) {
      const newMenuDoc: MenuDocument = { type: 'menu', items: [], categories: [] };
      await collection.insertOne(newMenuDoc);
      menuDoc = await collection.findOne({ type: 'menu' });
    }

    if (updates.type === 'item') {
      // Validate item data
      if (!updates.data || typeof updates.data !== 'object') {
        return addSecurityHeaders(NextResponse.json({
          error: 'Invalid item data'
        }, { status: 400 }));
      }

      const itemData = updates.data;
      const validatedItem: MenuItem = {
        id: validators.sanitizeString(itemData.id || '', 50),
        name: validators.sanitizeString(itemData.name || '', 200),
        description: validators.sanitizeString(itemData.description || '', 500),
        price: typeof itemData.price === 'number' && itemData.price >= 0 && itemData.price <= 10000
          ? Math.round(itemData.price * 100) / 100 : 0,
        category: validators.sanitizeString(itemData.category || '', 100),
        image: validators.sanitizeString(itemData.image || '', 500),
        available: typeof itemData.available === 'boolean' ? itemData.available : true,
        tags: Array.isArray(itemData.tags)
          ? itemData.tags.slice(0, 10).map((tag: any) => validators.sanitizeString(tag, 50))
          : []
      };

      // Required field validation
      if (!validatedItem.id || !validatedItem.name || validatedItem.price <= 0) {
        return addSecurityHeaders(NextResponse.json({
          error: 'Item ID, name, and valid price are required'
        }, { status: 400 }));
      }

      await collection.updateOne(
        { type: 'menu' },
        { $push: { items: validatedItem } } as any
      );

      const response = NextResponse.json({
        success: true,
        data: validatedItem
      });

      return addSecurityHeaders(response);
    }
    else if (updates.type === 'category') {
      // Validate category data
      if (!updates.data || typeof updates.data !== 'object') {
        return addSecurityHeaders(NextResponse.json({
          error: 'Invalid category data'
        }, { status: 400 }));
      }

      const categoryData = updates.data;
      const validatedCategory: MenuCategory = {
        id: validators.sanitizeString(categoryData.id || '', 50),
        name: validators.sanitizeString(categoryData.name || '', 100),
        icon: validators.sanitizeString(categoryData.icon || '', 100),
        emoji: validators.sanitizeString(categoryData.emoji || '', 10)
      };

      // Required field validation
      if (!validatedCategory.id || !validatedCategory.name) {
        return addSecurityHeaders(NextResponse.json({
          error: 'Category ID and name are required'
        }, { status: 400 }));
      }

      await collection.updateOne(
        { type: 'menu' },
        { $push: { categories: validatedCategory } } as any
      );

      const response = NextResponse.json({
        success: true,
        data: validatedCategory
      });

      return addSecurityHeaders(response);
    }
    else {
      return addSecurityHeaders(NextResponse.json({
        error: 'Invalid update type. Must be "item" or "category"'
      }, { status: 400 }));
    }
  } catch (error) {
    console.error('POST Error:', error);
    return addSecurityHeaders(NextResponse.json({
      error: 'Failed to create menu item/category'
    }, { status: 500 }));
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
