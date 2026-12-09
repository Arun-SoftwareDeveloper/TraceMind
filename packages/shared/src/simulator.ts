import type { SimulationScenarioId, SimulationScenarioMeta } from '@tracemind/types';

export const SIMULATION_SCENARIOS: SimulationScenarioMeta[] = [
  {
    id: 'A',
    name: 'Database Connection Pool Exhaustion',
    description:
      'PostgreSQL connection pool saturates under checkout load, causing connection acquisition timeouts and HTTP 500s.',
    primaryService: 'payment-service',
    expectedSeverity: 'CRITICAL',
  },
  {
    id: 'B',
    name: 'Payment Service Timeout',
    description:
      'Upstream gateway latency spikes trigger cascading 504 timeouts across order-service and api-gateway.',
    primaryService: 'order-service',
    expectedSeverity: 'HIGH',
  },
  {
    id: 'C',
    name: 'Redis Cache Failure',
    description:
      'Redis cluster failover causes ECONNREFUSED cache misses, spiking database read latency across catalog-service.',
    primaryService: 'catalog-service',
    expectedSeverity: 'HIGH',
  },
  {
    id: 'D',
    name: 'Authentication Token Expiration',
    description:
      'Signing key rotation mismatch causes a burst of 401 Unauthorized responses across auth-service and api-gateway.',
    primaryService: 'auth-service',
    expectedSeverity: 'MEDIUM',
  },
  {
    id: 'E',
    name: 'Memory Leak & Latency Degradation',
    description:
      'Heap usage climbs steadily in analytics-worker leading to GC pauses, latency spikes, and OOMKilled restarts.',
    primaryService: 'analytics-worker',
    expectedSeverity: 'CRITICAL',
  },
  {
    id: 'F',
    name: 'Third-Party API Unavailability',
    description:
      'External shipping carrier API returns 503 Service Unavailable, exhausting retry budgets in fulfillment-service.',
    primaryService: 'fulfillment-service',
    expectedSeverity: 'HIGH',
  },
];

interface SimEvent {
  offsetSec: number;
  level: 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
  service: string;
  requestId: string;
  traceId: string;
  statusCode?: number;
  latencyMs?: number;
  message: string;
  stackTrace?: string;
}

const SCENARIO_EVENTS: Record<SimulationScenarioId, SimEvent[]> = {
  A: [
    { offsetSec: 0, level: 'INFO', service: 'api-gateway', requestId: 'REQ-8870', traceId: 'TRC-101', statusCode: 200, latencyMs: 42, message: '[SIMULATED] POST /api/checkout routed to payment-service' },
    { offsetSec: 3, level: 'WARN', service: 'payment-service', requestId: 'REQ-8871', traceId: 'TRC-102', latencyMs: 1850, message: '[SIMULATED] DB pool utilization at 92% (46/50 active connections)' },
    { offsetSec: 7, level: 'WARN', service: 'payment-service', requestId: 'REQ-8872', traceId: 'TRC-103', latencyMs: 4950, message: '[SIMULATED] Waiting for available connection from pg-pool (queue=14)' },
    { offsetSec: 12, level: 'ERROR', service: 'payment-service', requestId: 'REQ-8871', traceId: 'TRC-102', statusCode: 500, latencyMs: 5012, message: '[SIMULATED] Connection acquisition timeout after 5000ms from pg-pool', stackTrace: 'TimeoutError: ResourceRequest timed out\n  at Pool.acquire (pg-pool/index.js:142:11)' },
    { offsetSec: 14, level: 'ERROR', service: 'api-gateway', requestId: 'REQ-8871', traceId: 'TRC-102', statusCode: 500, latencyMs: 5045, message: '[SIMULATED] Upstream payment-service returned HTTP 500 Internal Server Error' },
    { offsetSec: 18, level: 'FATAL', service: 'payment-service', requestId: 'REQ-8873', traceId: 'TRC-104', statusCode: 500, latencyMs: 5008, message: '[SIMULATED] Connection acquisition timeout; circuit breaker OPEN for db-primary' },
  ],
  B: [
    { offsetSec: 0, level: 'INFO', service: 'order-service', requestId: 'REQ-9101', traceId: 'TRC-201', statusCode: 200, latencyMs: 110, message: '[SIMULATED] Order created, initiating payment capture' },
    { offsetSec: 5, level: 'WARN', service: 'payment-service', requestId: 'REQ-9102', traceId: 'TRC-202', latencyMs: 4200, message: '[SIMULATED] Downstream payment processor response slow (4200ms)' },
    { offsetSec: 10, level: 'ERROR', service: 'order-service', requestId: 'REQ-9102', traceId: 'TRC-202', statusCode: 504, latencyMs: 10005, message: '[SIMULATED] Request timeout calling http://payment-service/capture after 10000ms' },
    { offsetSec: 15, level: 'ERROR', service: 'api-gateway', requestId: 'REQ-9103', traceId: 'TRC-203', statusCode: 504, latencyMs: 10020, message: '[SIMULATED] Gateway Timeout 504 waiting on order-service' },
  ],
  C: [
    { offsetSec: 0, level: 'INFO', service: 'catalog-service', requestId: 'REQ-7001', traceId: 'TRC-301', statusCode: 200, latencyMs: 18, message: '[SIMULATED] Cache HIT for product:sku-442' },
    { offsetSec: 4, level: 'ERROR', service: 'catalog-service', requestId: 'REQ-7002', traceId: 'TRC-302', latencyMs: 310, message: '[SIMULATED] Redis ECONNREFUSED 10.0.2.14:6379 - falling back to primary DB' },
    { offsetSec: 9, level: 'WARN', service: 'catalog-service', requestId: 'REQ-7003', traceId: 'TRC-303', latencyMs: 1420, message: '[SIMULATED] High DB read latency due to 100% Redis cache miss rate' },
    { offsetSec: 14, level: 'ERROR', service: 'api-gateway', requestId: 'REQ-7004', traceId: 'TRC-304', statusCode: 500, latencyMs: 3200, message: '[SIMULATED] catalog-service failed with HTTP 500 during cache fallback' },
  ],
  D: [
    { offsetSec: 0, level: 'INFO', service: 'auth-service', requestId: 'REQ-6001', traceId: 'TRC-401', statusCode: 200, latencyMs: 25, message: '[SIMULATED] JWT signing key rotated to key-id=v4' },
    { offsetSec: 6, level: 'WARN', service: 'api-gateway', requestId: 'REQ-6002', traceId: 'TRC-402', statusCode: 401, latencyMs: 12, message: '[SIMULATED] JWT verification failed: invalid signature for kid=v3' },
    { offsetSec: 10, level: 'ERROR', service: 'auth-service', requestId: 'REQ-6003', traceId: 'TRC-403', statusCode: 401, latencyMs: 15, message: '[SIMULATED] Authentication spike: 480 unauthorized token errors in 60s' },
  ],
  E: [
    { offsetSec: 0, level: 'INFO', service: 'analytics-worker', requestId: 'REQ-5001', traceId: 'TRC-501', latencyMs: 220, message: '[SIMULATED] Heap usage 680MB / 1024MB processing batch-88' },
    { offsetSec: 5, level: 'WARN', service: 'analytics-worker', requestId: 'REQ-5002', traceId: 'TRC-502', latencyMs: 2900, message: '[SIMULATED] Heap usage 940MB / 1024MB; long GC pause detected (1.8s)' },
    { offsetSec: 11, level: 'FATAL', service: 'analytics-worker', requestId: 'REQ-5003', traceId: 'TRC-503', statusCode: 500, latencyMs: 8400, message: '[SIMULATED] JavaScript heap out of memory - worker process OOMKilled' },
  ],
  F: [
    { offsetSec: 0, level: 'INFO', service: 'fulfillment-service', requestId: 'REQ-4001', traceId: 'TRC-601', statusCode: 200, latencyMs: 190, message: '[SIMULATED] Dispatching shipment label request to CarrierAPI' },
    { offsetSec: 4, level: 'ERROR', service: 'fulfillment-service', requestId: 'REQ-4002', traceId: 'TRC-602', statusCode: 503, latencyMs: 2100, message: '[SIMULATED] Third-party CarrierAPI returned HTTP 503 Service Unavailable' },
    { offsetSec: 9, level: 'ERROR', service: 'fulfillment-service', requestId: 'REQ-4003', traceId: 'TRC-603', statusCode: 502, latencyMs: 6400, message: '[SIMULATED] Retry budget exhausted for CarrierAPI after 3 attempts' },
  ],
};

/**
 * Generates deterministic NDJSON synthetic logs for the given scenario.
 */
export function generateSimulatedLogs(scenarioId: SimulationScenarioId): string {
  const baseTime = new Date('2026-12-04T10:30:00.000Z').getTime();
  const events = SCENARIO_EVENTS[scenarioId];
  return events
    .map((ev) =>
      JSON.stringify({
        timestamp: new Date(baseTime + ev.offsetSec * 1000).toISOString(),
        level: ev.level,
        service: ev.service,
        environment: 'production',
        requestId: ev.requestId,
        traceId: ev.traceId,
        statusCode: ev.statusCode,
        latencyMs: ev.latencyMs,
        message: ev.message,
        stackTrace: ev.stackTrace,
        simulated: true,
        scenarioId,
      }),
    )
    .join('\n');
}
