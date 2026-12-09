import mongoose from 'mongoose';

const TEST_MONGO_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://localhost:27017/tracemind_test';

export async function setupTestDb(): Promise<void> {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(TEST_MONGO_URI);
  }
}

export async function clearTestDb(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key]?.deleteMany({});
  }
}

export async function teardownTestDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
