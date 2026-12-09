import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { Organization } from '../models/Organization.js';
import { Workspace } from '../models/Workspace.js';

export const billingRouter = Router();

export const PLAN_CATALOG = [
  {
    tier: 'FREE',
    name: 'Free',
    priceInr: 0,
    priceUsd: 0,
    limits: { workspaces: 1, investigationsPerMonth: 20, maxFileMb: 5, retentionDays: 7 },
    features: ['6-Scenario Incident Simulator', 'Standard Incident Reports', '2 Team Members'],
  },
  {
    tier: 'DEVELOPER',
    name: 'Developer',
    priceInr: 999,
    priceUsd: 12,
    limits: { workspaces: 3, investigationsPerMonth: 200, maxFileMb: 25, retentionDays: 30 },
    features: ['3 Workspaces', '200 Investigations/mo', 'MD & JSON Report Exports'],
  },
  {
    tier: 'TEAM',
    name: 'Team',
    priceInr: 3999,
    priceUsd: 49,
    limits: { workspaces: 10, investigationsPerMonth: 1000, maxFileMb: 100, retentionDays: 90 },
    features: ['RBAC & Shared Investigations', '90-Day Retention', 'Slack & Discord Webhooks'],
  },
  {
    tier: 'ENTERPRISE',
    name: 'Enterprise',
    priceInr: 14999,
    priceUsd: 179,
    limits: { workspaces: 999, investigationsPerMonth: 99999, maxFileMb: 500, retentionDays: 365 },
    features: ['Unlimited Workspaces', 'Custom Retention & Audit Trails', 'Dedicated Deployment'],
  },
];

billingRouter.get('/plans', (_req, res) => {
  res.json({ data: PLAN_CATALOG });
});

const checkoutSchema = z.object({
  tier: z.enum(['FREE', 'DEVELOPER', 'TEAM', 'ENTERPRISE']),
});

billingRouter.post(
  '/checkout-demo',
  requireAuth,
  requireWorkspaceRole('OWNER'),
  validateBody(checkoutSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const ws = await Workspace.findById(req.workspace!.id).lean();
      if (!ws) {
        res.status(404).json({ error: { message: 'Workspace not found' } });
        return;
      }

      await Organization.updateOne(
        { _id: ws.organizationId },
        { $set: { planTier: req.body.tier } },
      );

      res.json({
        data: {
          mode: 'RAZORPAY_TEST_DEMO',
          tier: req.body.tier,
          orderId: `order_demo_${crypto.randomBytes(6).toString('hex')}`,
          status: 'activated',
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

billingRouter.post('/webhook', (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  const signature = req.headers['x-razorpay-signature'] as string | undefined;
  if (!secret || !signature) {
    res.status(400).json({ error: 'Missing webhook signature or secret' });
    return;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(req.body))
    .digest('hex');

  if (expected !== signature) {
    res.status(401).json({ error: 'Invalid webhook signature' });
    return;
  }

  res.json({ received: true });
});
