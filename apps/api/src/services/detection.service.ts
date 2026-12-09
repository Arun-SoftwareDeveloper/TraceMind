import type { IncidentSeverity } from '@tracemind/types';
import { Incident, type IIncident } from '../models/Incident.js';
import { LogEntry } from '../models/LogEntry.js';
import { Service } from '../models/Service.js';
import { Workspace } from '../models/Workspace.js';

interface DetectionRule {
  id: string;
  label: string;
  regex: RegExp;
  baseSeverity: IncidentSeverity;
}

const DETECTION_RULES: DetectionRule[] = [
  {
    id: 'DB_POOL_EXHAUSTION',
    label: 'Database Connection Pool Exhaustion',
    regex: /pg-pool|connection acquisition timeout|pool utilization|db-primary/i,
    baseSeverity: 'CRITICAL',
  },
  {
    id: 'MEMORY_OOM',
    label: 'Memory Exhaustion / OOM',
    regex: /heap out of memory|oomkilled|long gc pause/i,
    baseSeverity: 'CRITICAL',
  },
  {
    id: 'CACHE_FAILURE',
    label: 'Redis / Cache Failure',
    regex: /redis.*econnrefused|cache miss rate|6379/i,
    baseSeverity: 'HIGH',
  },
  {
    id: 'TIMEOUT_CASCADE',
    label: 'Upstream Timeout Cascade',
    regex: /gateway timeout|request timeout|timed out|etimedout|504/i,
    baseSeverity: 'HIGH',
  },
  {
    id: 'THIRD_PARTY_5XX',
    label: 'Third-Party API Unavailability',
    regex: /503 service unavailable|retry budget exhausted|carrierapi/i,
    baseSeverity: 'HIGH',
  },
  {
    id: 'AUTH_FAILURE_BURST',
    label: 'Authentication / Token Failure',
    regex: /invalid signature|unauthorized|jwt verification failed|401/i,
    baseSeverity: 'MEDIUM',
  },
];

const SEVERITY_RANK: Record<IncidentSeverity, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

export async function detectIncidentsForLogFile(params: {
  workspaceId: string;
  logFileId: string;
  isSimulated: boolean;
}): Promise<IIncident | null> {
  const { workspaceId, logFileId, isSimulated } = params;
  const entries = await LogEntry.find({ workspaceId, logFileId })
    .sort({ timestamp: 1 })
    .lean();

  if (entries.length === 0) return null;

  const workspace = await Workspace.findById(workspaceId).lean();
  const errorSpikeThreshold = workspace?.settings?.errorSpikeThreshold ?? 10;

  const errorEntries = entries.filter((e) => e.level === 'ERROR' || e.level === 'FATAL');
  const warningEntries = entries.filter((e) => e.level === 'WARN');

  // Update discovered service health
  const serviceStats = new Map<string, { errors: number; fatals: number; lastSeen: Date }>();
  for (const e of entries) {
    const curr = serviceStats.get(e.service) ?? { errors: 0, fatals: 0, lastSeen: e.timestamp };
    if (e.level === 'ERROR') curr.errors += 1;
    if (e.level === 'FATAL') curr.fatals += 1;
    if (e.timestamp > curr.lastSeen) curr.lastSeen = e.timestamp;
    serviceStats.set(e.service, curr);
  }

  for (const [serviceName, st] of serviceStats.entries()) {
    const healthStatus =
      st.fatals > 0 || st.errors >= 3 ? 'CRITICAL' : st.errors > 0 ? 'DEGRADED' : 'HEALTHY';
    await Service.findOneAndUpdate(
      { workspaceId, name: serviceName },
      {
        $set: { healthStatus, lastSeenAt: st.lastSeen },
        $inc: { errorCount: st.errors + st.fatals },
      },
      { upsert: true, new: true },
    );
  }

  // Match detection rules
  const matchedRuleIds = new Set<string>();
  const matchedLabels: string[] = [];
  let highestSeverity: IncidentSeverity = 'LOW';

  for (const entry of entries) {
    if (entry.level === 'INFO' || entry.level === 'DEBUG') continue;
    const text = `${entry.message} ${entry.stackTrace ?? ''} ${entry.statusCode ?? ''}`;
    for (const rule of DETECTION_RULES) {
      if (rule.regex.test(text) && !matchedRuleIds.has(rule.id)) {
        matchedRuleIds.add(rule.id);
        matchedLabels.push(rule.label);
        if (SEVERITY_RANK[rule.baseSeverity] > SEVERITY_RANK[highestSeverity]) {
          highestSeverity = rule.baseSeverity;
        }
      }
    }
    if ((entry.statusCode ?? 0) >= 500 && !matchedRuleIds.has('HTTP_5XX_SPIKE')) {
      matchedRuleIds.add('HTTP_5XX_SPIKE');
      if (SEVERITY_RANK.HIGH > SEVERITY_RANK[highestSeverity]) {
        highestSeverity = 'HIGH';
      }
    }
  }

  if (errorEntries.length === 0 && matchedRuleIds.size === 0) {
    return null;
  }

  if (
    entries.some((e) => e.level === 'FATAL') ||
    errorEntries.length >= errorSpikeThreshold
  ) {
    highestSeverity = 'CRITICAL';
  } else if (errorEntries.length >= 2 && SEVERITY_RANK[highestSeverity] < SEVERITY_RANK.HIGH) {
    highestSeverity = 'HIGH';
  }

  const affectedServices = Array.from(
    new Set(
      entries
        .filter((e) => e.level === 'ERROR' || e.level === 'FATAL' || e.level === 'WARN')
        .map((e) => e.service),
    ),
  );

  const primaryTitle =
    matchedLabels[0] ??
    `Error Spike in ${affectedServices[0] ?? 'application'} (${errorEntries.length} errors)`;

  const incident = await Incident.create({
    workspaceId,
    logFileId,
    title: isSimulated ? `[SIMULATED] ${primaryTitle}` : primaryTitle,
    severity: highestSeverity,
    status: 'OPEN',
    affectedServices,
    errorCount: errorEntries.length,
    warningCount: warningEntries.length,
    matchedRules: Array.from(matchedRuleIds),
    startedAt: entries[0]!.timestamp,
    endedAt: entries[entries.length - 1]!.timestamp,
    isSimulated,
  });

  return incident;
}
