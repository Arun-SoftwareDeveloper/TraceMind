import { parseAndNormalizeLogs } from '@tracemind/shared';
import type { LogFormat } from '@tracemind/types';
import { LogEntry } from '../models/LogEntry.js';
import { LogFile } from '../models/LogFile.js';
import { detectIncidentsForLogFile } from './detection.service.js';
import { readRawLogObject } from './storage.service.js';

export async function processLogFileIngestion(params: {
  logFileId: string;
  workspaceId: string;
  format: LogFormat;
  storageKey: string;
  isSimulated: boolean;
  deduplicate?: boolean;
  retentionDays?: number;
}): Promise<{ parsedEntries: number; errorCount: number }> {
  const {
    logFileId,
    workspaceId,
    format,
    storageKey,
    isSimulated,
    deduplicate = false,
    retentionDays = 7,
  } = params;

  await LogFile.updateOne({ _id: logFileId }, { $set: { status: 'PROCESSING' } });

  try {
    const rawContent = await readRawLogObject(storageKey);
    const result = parseAndNormalizeLogs(rawContent, format, deduplicate);
    const expiresAt = new Date(Date.now() + retentionDays * 24 * 60 * 60 * 1000);

    if (result.entries.length > 0) {
      const docs = result.entries.map((e) => ({
        workspaceId,
        logFileId,
        ...e,
        isSimulated,
        expiresAt,
      }));
      await LogEntry.insertMany(docs, { ordered: false });
    }

    const errorCount = result.entries.filter(
      (e) => e.level === 'ERROR' || e.level === 'FATAL',
    ).length;

    await LogFile.updateOne(
      { _id: logFileId },
      {
        $set: {
          status: 'PROCESSED',
          stats: {
            totalLines: result.totalLines,
            parsedEntries: result.entries.length,
            malformedLines: result.malformedLines,
            errorCount,
          },
        },
      },
    );

    await detectIncidentsForLogFile({ workspaceId, logFileId, isSimulated });

    return { parsedEntries: result.entries.length, errorCount };
  } catch (err) {
    await LogFile.updateOne(
      { _id: logFileId },
      {
        $set: {
          status: 'FAILED',
          errorMessage: err instanceof Error ? err.message : 'Ingestion failed',
        },
      },
    );
    throw err;
  }
}
