import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.warn('⚠️ MONGODB_URI not defined — DB operations will be skipped.');
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

let cached: MongooseCache = global.mongooseCache as MongooseCache;
if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

// Timeout helper — returns null after ms instead of hanging forever
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

export async function connectToDatabase() {
  if (!MONGODB_URI) return null;

  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 4000, // Give up after 4s
      connectTimeoutMS: 4000,
    }).then((m) => {
      console.log('📦 Connected to MongoDB');
      return m;
    });
  }

  try {
    // Race: either connect within 5s or return null (offline mode)
    const result = await withTimeout(cached.promise, 5000);
    if (result === null) {
      console.warn('⚠️ MongoDB connection timed out — running in offline mode');
      cached.promise = null; // Reset so next request retries
      return null;
    }
    cached.conn = result;
  } catch (e) {
    cached.promise = null;
    console.warn('⚠️ MongoDB connection failed — running in offline mode:', (e as Error).message);
    return null; // Don't throw — app works without DB
  }

  return cached.conn;
}
