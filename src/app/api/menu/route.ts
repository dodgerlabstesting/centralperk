import { NextResponse } from 'next/server';
import path from 'path';
import { promises as fs } from 'fs';

const menuPath = path.join(process.cwd(), 'src/data/menuData.json');

export async function GET() {
  try {
    const fileContents = await fs.readFile(menuPath, 'utf8');
    const menuData = JSON.parse(fileContents);
    return NextResponse.json(menuData);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to load menu' }, { status: 500 });
  }
}

// Add POST method for creating new items and categories
export async function POST(req: Request) {
  try {
    const updates = await req.json();
    const fileContents = await fs.readFile(menuPath, 'utf8');
    const currentData = JSON.parse(fileContents);

    // Handle new item creation
    if (updates.type === 'item') {
      const newItem = updates.data;
      currentData.items.push(newItem);
      
      await fs.writeFile(menuPath, JSON.stringify(currentData, null, 2));
      return NextResponse.json({ success: true, data: newItem });
    }
    // Handle new category creation
    else if (updates.type === 'category') {
      const newCategory = updates.data;
      currentData.categories.push(newCategory);
      
      await fs.writeFile(menuPath, JSON.stringify(currentData, null, 2));
      return NextResponse.json({ success: true, data: newCategory });
    }

    return NextResponse.json({ error: 'Invalid request type' }, { status: 400 });
  } catch (error) {
    console.error('POST Error:', error);
    return NextResponse.json({ error: 'Failed to create item/category' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const updates = await req.json();
    const fileContents = await fs.readFile(menuPath, 'utf8');
    const currentData = JSON.parse(fileContents);

    // Handle item updates
    if (updates.type === 'item') {
      const updatedItems = currentData.items.map((item: any) => 
        item.id === updates.data.id ? updates.data : item
      );
      
      await fs.writeFile(menuPath, JSON.stringify({ 
        ...currentData, 
        items: updatedItems 
      }, null, 2));
      
      return NextResponse.json({ success: true, data: updates.data });
    }
    // Handle category updates
    else if (updates.type === 'categories') {
      await fs.writeFile(menuPath, JSON.stringify({ 
        ...currentData, 
        categories: updates.data 
      }, null, 2));
      
      return NextResponse.json({ success: true });
    }
    // Handle full menu update
    else {
      await fs.writeFile(menuPath, JSON.stringify(updates, null, 2));
      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error('PUT Error:', error);
    return NextResponse.json({ error: 'Failed to update menu' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { type, id } = await req.json();
    const fileContents = await fs.readFile(menuPath, 'utf8');
    const currentData = JSON.parse(fileContents);

    if (type === 'item') {
      currentData.items = currentData.items.filter((item: any) => item.id !== id);
    } else if (type === 'category') {
      currentData.categories = currentData.categories.filter((cat: any) => cat.id !== id);
    }

    await fs.writeFile(menuPath, JSON.stringify(currentData, null, 2));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE Error:', error);
    return NextResponse.json({ error: 'Failed to delete item/category' }, { status: 500 });
  }
}
