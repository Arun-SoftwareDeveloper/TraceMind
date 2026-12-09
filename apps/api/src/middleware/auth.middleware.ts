import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError, hasRequiredRole } from '@tracemind/shared';
import type { WorkspaceRole } from '@tracemind/types';
import { verifyAccessToken } from '../services/token.service.js';
import { WorkspaceMember } from '../models/WorkspaceMember.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
  workspace?: {
    id: string;
    role: WorkspaceRole;
  };
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or invalid Authorization header'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired access token'));
  }
}

export function requireWorkspaceRole(minRole: WorkspaceRole) {
  return async (
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const workspaceId =
        (req.headers['x-workspace-id'] as string | undefined) ||
        (req.baseUrl.endsWith('/workspaces') ? (req.params.id as string | undefined) : undefined);

      if (!workspaceId) {
        throw new ForbiddenError('Workspace ID is required');
      }

      const membership = await WorkspaceMember.findOne({
        workspaceId,
        userId: req.user.id,
      }).lean();

      if (!membership) {
        throw new ForbiddenError('Not a member of this workspace');
      }

      if (!hasRequiredRole(membership.role, minRole)) {
        throw new ForbiddenError(`Requires ${minRole} role or higher`);
      }

      req.workspace = {
        id: workspaceId,
        role: membership.role,
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}
