import dotenv from 'dotenv';
import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { connectDatabase } from '../../api/src/config/db.js';
import { processLogFileIngestion } from '../../api/src/services/log-ingestion.service.js';
import type { LogIngestionJobPayload } from '../../api/src/services/queue.service.js';

dotenv.config({ path: '../../.env' });
dotenv.config();

async function startWorker() {
  await connectDatabase();

  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

  const worker = new Worker<LogIngestionJobPayload>(
    'log-ingestion',
    async (job) => {
      console.log(`[worker] processing log-ingestion job ${job.id} (file=${job.data.logFileId})`);
      const result = await processLogFileIngestion(job.data);
      console.log(`[worker] completed job ${job.id}: ${result.parsedEntries} entries`);
      return result;
    },
    { connection, concurrency: 5 },
  );

  worker.on('failed', (job, err) => {
    console.error(`[worker] job ${job?.id} failed:`, err);
  });

  console.log('[tracemind-worker] BullMQ worker listening on queue: log-ingestion');
}

startWorker().catch((err) => {
  console.error('[tracemind-worker] fatal error:', err);
  process.exit(1);
});
