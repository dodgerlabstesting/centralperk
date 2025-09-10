import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb'; // Added ObjectId
import { checkAuth } from '@/lib/auth-check';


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
