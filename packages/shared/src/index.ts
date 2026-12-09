import type { WorkspaceRole } from '@tracemind/types';

export * from './errors.js';
export * from './secret-redactor.js';
export * from './log-parser.js';
export * from './simulator.js';

export const ROLE_HIERARCHY: Record<WorkspaceRole, number> = {
  VIEWER: 1,
  DEVELOPER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export function hasRequiredRole(userRole: WorkspaceRole, requiredRole: WorkspaceRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
