const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001/api';

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

function mapFriendlyError(status: number, serverMsg?: string): string {
  if (status === 401) return serverMsg || 'Your session has expired. Please sign in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'We could not find the requested information.';
  if (status === 429) return 'Too many requests. Please wait a moment before trying again.';
  if (status >= 500) return 'Something went wrong on our end. Please try again shortly.';
  return serverMsg || `Request failed (${status})`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string | null; workspaceId?: string | null } = {},
): Promise<T> {
  const { token, workspaceId, headers, ...rest } = options;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(workspaceId ? { 'X-Workspace-Id': workspaceId } : {}),
        ...headers,
      },
    });
  } catch {
    throw new Error('Unable to connect to TraceMind API. Please check your connection.');
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ApiErrorPayload;
    throw new Error(mapFriendlyError(res.status, body.error?.message));
  }

  return (await res.json()) as T;
}

export async function downloadReportFile(params: {
  reportId: string;
  format: 'md' | 'json';
  token: string | null;
  workspaceId: string | null;
}): Promise<void> {
  const { reportId, format, token, workspaceId } = params;
  const res = await fetch(`${API_BASE}/reports/${reportId}/export?format=${format}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(workspaceId ? { 'X-Workspace-Id': workspaceId } : {}),
    },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as ApiErrorPayload;
    throw new Error(mapFriendlyError(res.status, body.error?.message));
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tracemind-report-${reportId}.${format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
