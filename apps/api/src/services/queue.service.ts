import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import type { LogFormat } from '@tracemind/types';
import { env } from '../config/env.js';
import { processLogFileIngestion } from './log-ingestion.service.js';

export interface LogIngestionJobPayload {
  logFileId: string;
  workspaceId: string;
  format: LogFormat;
  storageKey: string;
  isSimulated: boolean;
  deduplicate?: boolean;
}

let queue: Queue<LogIngestionJobPayload> | null = null;

function getQueue(): Queue<LogIngestionJobPayload> | null {
  if (env.NODE_ENV === 'test') return null;
  if (!queue) {
    const connection = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      retryStrategy: () => null,
    });
    queue = new Queue<LogIngestionJobPayload>('log-ingestion', { connection });
  }
  return queue;
}

/**
 * Enqueues log ingestion on BullMQ; falls back to inline processing
 * if Redis is unavailable (e.g., in test mode or standalone dev).
 */
export async function enqueueLogIngestion(
  payload: LogIngestionJobPayload,
): Promise<{ queued: boolean }> {
  const q = getQueue();
  if (q) {
    try {
      await q.add('normalize', payload, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
      });
      return { queued: true };
    } catch (err) {
      console.warn('[queue] Redis unavailable, processing log ingestion inline:', err);
    }
  }

  await processLogFileIngestion(payload);
  return { queued: false };
}
