import { describe, expect, it } from 'vitest';
import { generateSimulatedLogs, parseAndNormalizeLogs, redactSecrets } from '../index.js';

describe('Secret Redactor & Log Parsers', () => {
  it('redacts Bearer tokens, AWS keys, and DB credentials', () => {
    const raw =
      'Auth failed Bearer eyJhbGciOiJIUzI1NiJ9.abc.def mongodb://admin:SuperSecret99@db.local:27017 AKIAIOSFODNN7EXAMPLE';
    const redacted = redactSecrets(raw);
    expect(redacted).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(redacted).not.toContain('SuperSecret99');
    expect(redacted).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(redacted).toContain('[REDACTED_SECRET]');
    expect(redacted).toContain('[REDACTED_AWS_KEY]');
  });

  it('parses NDJSON logs and quarantines malformed lines without crashing', () => {
    const input = [
      JSON.stringify({
        timestamp: '2026-12-04T10:00:00Z',
        level: 'ERROR',
        service: 'payment-service',
        message: 'Connection timeout api_key=sk-secret-123456',
      }),
      '{bad json line',
      JSON.stringify({
        level: 'INFO',
        service: 'api-gateway',
        message: 'Health check OK',
      }),
    ].join('\n');

    const result = parseAndNormalizeLogs(input, 'json');
    expect(result.totalLines).toBe(3);
    expect(result.malformedLines).toBe(1);
    expect(result.entries).toHaveLength(2);
    expect(result.entries[0]?.entryCode).toBe('LOG-1001');
    expect(result.entries[0]?.message).not.toContain('sk-secret-123456');
    expect(result.entries[1]?.timestampMissing).toBe(true);
  });

  it('parses CSV and TXT logs accurately', () => {
    const csv = `timestamp,level,service,message\n2026-12-04T10:00:00Z,WARN,auth-service,"Token expiring soon"`;
    const csvRes = parseAndNormalizeLogs(csv, 'csv');
    expect(csvRes.entries).toHaveLength(1);
    expect(csvRes.entries[0]?.level).toBe('WARN');

    const txt = `2026-12-04T10:00:00Z [ERROR] [order-service] Timeout calling payment-service traceId=TRC-99`;
    const txtRes = parseAndNormalizeLogs(txt, 'txt');
    expect(txtRes.entries[0]?.service).toBe('order-service');
    expect(txtRes.entries[0]?.traceId).toBe('TRC-99');
  });

  it('generates deterministic simulated logs for scenarios A-F', () => {
    const simA1 = generateSimulatedLogs('A');
    const simA2 = generateSimulatedLogs('A');
    expect(simA1).toBe(simA2);
    const parsed = parseAndNormalizeLogs(simA1, 'json');
    expect(parsed.entries.length).toBeGreaterThanOrEqual(5);
    expect(parsed.entries.some((e) => e.level === 'FATAL' || e.level === 'ERROR')).toBe(true);
  });
});
