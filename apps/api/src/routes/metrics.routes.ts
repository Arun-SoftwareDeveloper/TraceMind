import { Router } from 'express';
import { Incident } from '../models/Incident.js';
import { Investigation } from '../models/Investigation.js';
import { LogEntry } from '../models/LogEntry.js';

export const metricsRouter = Router();

metricsRouter.get('/', async (_req, res) => {
  try {
    const [incidents, investigations, logEntries] = await Promise.all([
      Incident.countDocuments().catch(() => 0),
      Investigation.countDocuments().catch(() => 0),
      LogEntry.countDocuments().catch(() => 0),
    ]);

    const lines = [
      '# HELP tracemind_incidents_total Total detected incidents across workspaces',
      '# TYPE tracemind_incidents_total gauge',
      `tracemind_incidents_total ${incidents}`,
      '# HELP tracemind_investigations_total Total AI investigations executed',
      '# TYPE tracemind_investigations_total gauge',
      `tracemind_investigations_total ${investigations}`,
      '# HELP tracemind_log_entries_total Total normalized log entries stored',
      '# TYPE tracemind_log_entries_total gauge',
      `tracemind_log_entries_total ${logEntries}`,
      '# HELP tracemind_process_uptime_seconds API process uptime in seconds',
      '# TYPE tracemind_process_uptime_seconds gauge',
      `tracemind_process_uptime_seconds ${Math.floor(process.uptime())}`,
    ];

    res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(`${lines.join('\n')}\n`);
  } catch {
    res.status(500).send('# metrics unavailable\n');
  }
});
