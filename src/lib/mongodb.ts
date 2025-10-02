import { MongoClient, MongoClientOptions } from 'mongodb';
import { sanitizeInput } from '@/lib/security';

if (!process.env.MONGODB_URI) {
  throw new Error('Please add your MongoDB URI to .env.local');
}

const uri = process.env.MONGODB_URI;
const options: MongoClientOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4, // Use IPv4, skip trying IPv6
  retryWrites: true,
  w: 'majority',
  maxIdleTimeMS: 30000,
  connectTimeoutMS: 10000,
};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === 'development') {
  let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect();
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

// Safe query builder to prevent NoSQL injection
export class SafeQuery {
  private query: any = {};

  static create(): SafeQuery {
    return new SafeQuery();
  }

  equals(field: string, value: any): SafeQuery {
    const sanitizedField = this.sanitizeFieldName(field);
    const sanitizedValue = sanitizeInput(value);
    this.query[sanitizedField] = sanitizedValue;
    return this;
  }

  in(field: string, values: any[]): SafeQuery {
    const sanitizedField = this.sanitizeFieldName(field);
    const sanitizedValues = values.slice(0, 100).map(v => sanitizeInput(v)); // Limit array size
    this.query[sanitizedField] = { $in: sanitizedValues };
    return this;
  }

  gt(field: string, value: any): SafeQuery {
    const sanitizedField = this.sanitizeFieldName(field);
    this.query[sanitizedField] = { $gt: sanitizeInput(value) };
    return this;
  }

  lt(field: string, value: any): SafeQuery {
    const sanitizedField = this.sanitizeFieldName(field);
    this.query[sanitizedField] = { $lt: sanitizeInput(value) };
    return this;
  }

  regex(field: string, pattern: string, options: string = 'i'): SafeQuery {
    const sanitizedField = this.sanitizeFieldName(field);
    // Escape special regex characters to prevent ReDoS attacks
    const escapedPattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    this.query[sanitizedField] = { $regex: escapedPattern, $options: options };
    return this;
  }

  and(queries: SafeQuery[]): SafeQuery {
    const andQueries = queries.map(q => q.build());
    this.query.$and = andQueries;
    return this;
  }

  or(queries: SafeQuery[]): SafeQuery {
    const orQueries = queries.map(q => q.build());
    this.query.$or = orQueries;
    return this;
  }

  private sanitizeFieldName(field: string): string {
    // Only allow alphanumeric characters, underscores, and dots for nested fields
    return field.replace(/[^a-zA-Z0-9_.]/g, '').substring(0, 50);
  }

  build(): any {
    return this.query;
  }
}

// Safe database operations
export async function safeFind(collection: any, query: any, options: any = {}) {
  try {
    const safeOptions = {
      ...options,
      limit: Math.min(options.limit || 100, 1000), // Prevent large result sets
      maxTimeMS: 30000 // Prevent long-running queries
    };
    
    const data = await collection.find(query, safeOptions).toArray();
    return { success: true, data };
  } catch (error) {
    console.error('Error in safeFind:', error);
    return { 
      success: false, 
      data: [], 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export async function safeFindOne(collection: any, query: any, options: any = {}) {
  try {
    const safeOptions = {
      ...options,
      maxTimeMS: 10000 // Prevent long-running queries
    };
    
    const data = await collection.findOne(query, safeOptions);
    return { success: true, data };
  } catch (error) {
    console.error('Error in safeFindOne:', error);
    return { 
      success: false, 
      data: null, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export async function safeInsertOne(collection: any, document: any) {
  try {
    const sanitizedDocument = sanitizeInput(document);
    const result = await collection.insertOne(sanitizedDocument);
    return { success: true, insertedId: result.insertedId };
  } catch (error) {
    console.error('Error in safeInsertOne:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export async function safeUpdateOne(collection: any, filter: any, update: any, options: any = {}) {
  try {
    const sanitizedFilter = sanitizeInput(filter);
    const sanitizedUpdate = sanitizeInput(update);
    const safeOptions = {
      ...options,
      maxTimeMS: 10000
    };
    
    const result = await collection.updateOne(sanitizedFilter, sanitizedUpdate, safeOptions);
    return { success: true, modifiedCount: result.modifiedCount };
  } catch (error) {
    console.error('Error in safeUpdateOne:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export async function safeDeleteOne(collection: any, filter: any) {
  try {
    const sanitizedFilter = sanitizeInput(filter);
    const result = await collection.deleteOne(sanitizedFilter);
    return { success: true, deletedCount: result.deletedCount };
  } catch (error) {
    console.error('Error in safeDeleteOne:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

export default clientPromise;
