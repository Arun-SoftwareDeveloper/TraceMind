export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'VIEWER';

export type PlanTier = 'FREE' | 'DEVELOPER' | 'TEAM' | 'ENTERPRISE';

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';

export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type IncidentStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'IGNORED';

export type InvestigationStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'DETECTING'
  | 'INVESTIGATING'
  | 'GENERATING_REPORT'
  | 'COMPLETED'
  | 'FAILED';

export type ConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'INCONCLUSIVE';

export interface UserDTO {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface WorkspaceDTO {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface EvidenceRef {
  logEntryId: string;
  entryCode: string;
  timestamp: string;
  service: string;
  level: LogLevel;
  excerpt: string;
  requestId?: string;
  traceId?: string;
}

export interface RootCauseHypothesisDTO {
  id: string;
  rank: number;
  title: string;
  explanation: string;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  evidenceRefs: EvidenceRef[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export type LogFormat = 'json' | 'txt' | 'csv';

export type SimulationScenarioId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface SimulationScenarioMeta {
  id: SimulationScenarioId;
  name: string;
  description: string;
  primaryService: string;
  expectedSeverity: IncidentSeverity;
}

export interface LogEntryDTO {
  id: string;
  workspaceId: string;
  logFileId: string;
  entryCode: string;
  timestamp: string;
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
  metadata?: Record<string, unknown>;
  isSimulated: boolean;
}

export interface LogFileDTO {
  id: string;
  workspaceId: string;
  filename: string;
  format: LogFormat;
  sizeBytes: number;
  status: 'UPLOADED' | 'PROCESSING' | 'PROCESSED' | 'FAILED';
  isSimulated: boolean;
  scenarioId?: SimulationScenarioId;
  stats: {
    totalLines: number;
    parsedEntries: number;
    malformedLines: number;
    errorCount: number;
  };
  createdAt: string;
}

export interface IncidentDTO {
  id: string;
  workspaceId: string;
  logFileId: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  affectedServices: string[];
  errorCount: number;
  warningCount: number;
  matchedRules: string[];
  startedAt: string;
  endedAt: string;
  resolvedAt?: string;
  isSimulated: boolean;
  createdAt: string;
}

export interface ServiceHealthDTO {
  id: string;
  name: string;
  healthStatus: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
  errorCount: number;
  lastSeenAt: string;
}

export interface DashboardMetricsDTO {
  totalIncidents: number;
  activeIncidents: number;
  resolvedIncidents: number;
  criticalErrors: number;
  avgInvestigationDurationMs: number;
  severityDistribution: Array<{ severity: IncidentSeverity; count: number }>;
  serviceHealth: ServiceHealthDTO[];
  recentIncidents: IncidentDTO[];
}
