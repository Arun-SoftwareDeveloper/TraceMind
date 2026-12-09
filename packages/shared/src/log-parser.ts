import crypto from 'node:crypto';
import type { LogFormat, LogLevel } from '@tracemind/types';
import { redactSecrets } from './secret-redactor.js';

export interface NormalizedLogRecord {
  entryCode: string;
  timestamp: Date;
  timestampMissing: boolean;
  level: LogLevel;
  service: string;
  environment: string;
  requestId?: string;
  traceId?: string;
  spanId?: string;
  message: string;
  stackTrace?: string;
  statusCode?: number;
  latencyMs?: number;
  metadata: Record<string, unknown>;
  contentHash: string;
}

export interface ParseLogsResult {
  entries: NormalizedLogRecord[];
  totalLines: number;
  malformedLines: number;
  duplicatesSkipped: number;
}

const VALID_LEVELS = new Set<LogLevel>(['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL']);

function normalizeLevel(raw: unknown): LogLevel {
  if (typeof raw !== 'string') return 'INFO';
  const upper = raw.trim().toUpperCase();
  if (upper === 'WARNING') return 'WARN';
  if (upper === 'CRITICAL' || upper === 'PANIC') return 'FATAL';
  if (upper === 'ERR') return 'ERROR';
  return VALID_LEVELS.has(upper as LogLevel) ? (upper as LogLevel) : 'INFO';
}

function parseTimestamp(raw: unknown): { date: Date; missing: boolean } {
  if (typeof raw === 'string' || typeof raw === 'number') {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return { date: d, missing: false };
    }
  }
  return { date: new Date(), missing: true };
}

function buildRecord(
  obj: Record<string, unknown>,
  index: number,
): NormalizedLogRecord {
  const { date, missing } = parseTimestamp(
    obj.timestamp ?? obj.time ?? obj.ts ?? obj['@timestamp'],
  );
  const rawMessage = String(obj.message ?? obj.msg ?? obj.error ?? JSON.stringify(obj));
  const rawStack = obj.stackTrace ?? obj.stack;

  const message = redactSecrets(rawMessage).slice(0, 4000);
  const stackTrace = typeof rawStack === 'string' ? redactSecrets(rawStack).slice(0, 8000) : undefined;
  const service = String(obj.service ?? obj.serviceName ?? obj.app ?? 'unknown-service').slice(0, 100);
  const environment = String(obj.environment ?? obj.env ?? 'production').slice(0, 40);
  const level = normalizeLevel(obj.level ?? obj.severity);

  const knownKeys = new Set([
    'timestamp',
    'time',
    'ts',
    '@timestamp',
    'level',
    'severity',
    'service',
    'serviceName',
    'app',
    'environment',
    'env',
    'requestId',
    'request_id',
    'traceId',
    'trace_id',
    'spanId',
    'span_id',
    'message',
    'msg',
    'error',
    'stackTrace',
    'stack',
    'statusCode',
    'status_code',
    'latencyMs',
    'latency_ms',
  ]);

  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!knownKeys.has(k)) {
      metadata[k] = typeof v === 'string' ? redactSecrets(v) : v;
    }
  }

  const contentHash = crypto
    .createHash('sha256')
    .update(`${date.toISOString()}|${level}|${service}|${message}`)
    .digest('hex');

  return {
    entryCode: `LOG-${1001 + index}`,
    timestamp: date,
    timestampMissing: missing,
    level,
    service,
    environment,
    requestId: (obj.requestId ?? obj.request_id) as string | undefined,
    traceId: (obj.traceId ?? obj.trace_id) as string | undefined,
    spanId: (obj.spanId ?? obj.span_id) as string | undefined,
    message,
    stackTrace,
    statusCode: typeof (obj.statusCode ?? obj.status_code) === 'number'
      ? Number(obj.statusCode ?? obj.status_code)
      : undefined,
    latencyMs: typeof (obj.latencyMs ?? obj.latency_ms) === 'number'
      ? Number(obj.latencyMs ?? obj.latency_ms)
      : undefined,
    metadata,
    contentHash,
  };
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

const TXT_LINE_REGEX =
  /^(?<timestamp>\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?)?\s*\[?(?<level>DEBUG|INFO|WARN|WARNING|ERROR|FATAL|CRITICAL)\]?\s*(?:\[(?<service>[^\]]+)\])?\s*(?<message>.+)$/i;

export function parseAndNormalizeLogs(
  rawContent: string,
  format: LogFormat,
  deduplicate = false,
): ParseLogsResult {
  const entries: NormalizedLogRecord[] = [];
  const seenHashes = new Set<string>();
  let totalLines = 0;
  let malformedLines = 0;
  let duplicatesSkipped = 0;

  const pushRecord = (obj: Record<string, unknown>) => {
    const rec = buildRecord(obj, entries.length);
    if (deduplicate && seenHashes.has(rec.contentHash)) {
      duplicatesSkipped += 1;
      return;
    }
    seenHashes.add(rec.contentHash);
    entries.push(rec);
  };

  if (format === 'json') {
    const trimmed = rawContent.trim();
    if (trimmed.startsWith('[')) {
      try {
        const arr = JSON.parse(trimmed) as unknown;
        if (Array.isArray(arr)) {
          totalLines = arr.length;
          for (const item of arr) {
            if (item && typeof item === 'object' && !Array.isArray(item)) {
              pushRecord(item as Record<string, unknown>);
            } else {
              malformedLines += 1;
            }
          }
          return { entries, totalLines, malformedLines, duplicatesSkipped };
        }
      } catch {
        // Fall through to NDJSON line-by-line parsing
      }
    }

    const lines = rawContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
    totalLines = lines.length;
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          pushRecord(parsed as Record<string, unknown>);
        } else {
          malformedLines += 1;
        }
      } catch {
        malformedLines += 1;
      }
    }
    return { entries, totalLines, malformedLines, duplicatesSkipped };
  }

  if (format === 'csv') {
    const lines = rawContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return { entries, totalLines: lines.length, malformedLines: lines.length, duplicatesSkipped };
    }
    const headers = parseCsvLine(lines[0]!).map((h) => h.replace(/^"|"$/g, ''));
    totalLines = lines.length - 1;
    for (let i = 1; i < lines.length; i += 1) {
      const cols = parseCsvLine(lines[i]!);
      if (cols.length !== headers.length) {
        malformedLines += 1;
        continue;
      }
      const row: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        const val = cols[idx] ?? '';
        if (h === 'statusCode' || h === 'latencyMs') {
          const num = Number(val);
          if (!Number.isNaN(num) && val !== '') row[h] = num;
        } else if (val !== '') {
          row[h] = val;
        }
      });
      pushRecord(row);
    }
    return { entries, totalLines, malformedLines, duplicatesSkipped };
  }

  // Plain text / syslog-style lines
  const lines = rawContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
  totalLines = lines.length;
  for (const line of lines) {
    const match = TXT_LINE_REGEX.exec(line.trim());
    if (match?.groups) {
      const reqMatch = /req(?:uest)?Id[=:]\s*([A-Za-z0-9_-]+)/i.exec(match.groups.message ?? '');
      const traceMatch = /traceId[=:]\s*([A-Za-z0-9_-]+)/i.exec(match.groups.message ?? '');
      pushRecord({
        timestamp: match.groups.timestamp,
        level: match.groups.level,
        service: match.groups.service ?? 'app-service',
        message: match.groups.message ?? line,
        requestId: reqMatch?.[1],
        traceId: traceMatch?.[1],
      });
    } else {
      pushRecord({
        level: /error|exception|failed|timeout/i.test(line) ? 'ERROR' : 'INFO',
        service: 'app-service',
        message: line,
      });
    }
  }

  return { entries, totalLines, malformedLines, duplicatesSkipped };
}
