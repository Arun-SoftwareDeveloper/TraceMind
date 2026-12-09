import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase(uri = env.MONGODB_URI): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  } catch (err) {
    const localUri = 'mongodb://localhost:27017/tracemind';
    if (uri !== localUri) {
      console.warn(
        `[db] Primary MONGODB_URI unreachable, falling back to local MongoDB (${localUri})`,
      );
      await mongoose.connect(localUri, { serverSelectionTimeoutMS: 5000 });
      return;
    }
    throw err;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
}
