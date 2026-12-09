'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserDTO, WorkspaceDTO } from '@tracemind/types';

interface AuthState {
  user: UserDTO | null;
  accessToken: string | null;
  refreshToken: string | null;
  workspaces: WorkspaceDTO[];
  activeWorkspaceId: string | null;
  theme: 'dark' | 'light';
  setSession: (payload: {
    user: UserDTO;
    accessToken: string;
    refreshToken: string;
    workspaces: WorkspaceDTO[];
  }) => void;
  setActiveWorkspace: (workspaceId: string) => void;
  toggleTheme: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      workspaces: [],
      activeWorkspaceId: null,
      theme: 'dark',
      setSession: ({ user, accessToken, refreshToken, workspaces }) =>
        set((state) => ({
          user,
          accessToken,
          refreshToken,
          workspaces,
          activeWorkspaceId:
            state.activeWorkspaceId && workspaces.some((w) => w.id === state.activeWorkspaceId)
              ? state.activeWorkspaceId
              : (workspaces[0]?.id ?? null),
        })),
      setActiveWorkspace: (workspaceId) => set({ activeWorkspaceId: workspaceId }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          workspaces: [],
          activeWorkspaceId: null,
        }),
    }),
    { name: 'tracemind-auth' },
  ),
);
