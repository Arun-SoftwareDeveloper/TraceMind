'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  AlertOctagon,
  Bot,
  CheckSquare,
  Clock,
  FileText,
  GitBranch,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  Plug,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  Wrench,
  X,
} from 'lucide-react';
import { AppSelect } from '@/components/ui/AppSelect';
import { CommandMenu } from '@/components/ui/CommandMenu';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { UserSilhouette } from '@/components/ui/UserSilhouette';
import { useAuthStore } from '@/store/auth-store';

const NAV_GROUPS = [
  {
    group: 'Command',
    items: [
      { href: '/', label: 'Overview', icon: LayoutDashboard },
      { href: '/incidents', label: 'Incidents', icon: AlertOctagon },
    ],
  },
  {
    group: 'Telemetry & Forensics',
    items: [
      { href: '/logs', label: 'Log Explorer', icon: ScrollText },
      { href: '/events', label: 'Event Explorer', icon: Layers },
      { href: '/traces', label: 'Trace Explorer', icon: Network },
      { href: '/timeline', label: 'Incident Timeline', icon: Clock },
    ],
  },
  {
    group: 'Intelligence & Remediation',
    items: [
      { href: '/investigations', label: 'AI Investigation', icon: Bot },
      { href: '/rca', label: 'Root Cause Analysis', icon: ShieldCheck },
      { href: '/services', label: 'Service Map', icon: GitBranch },
      { href: '/recommendations', label: 'Fix Recommendations', icon: Wrench },
      { href: '/verification', label: 'Verification Center', icon: CheckSquare },
    ],
  },
  {
    group: 'Governance',
    items: [
      { href: '/reports', label: 'Reports', icon: FileText },
      { href: '/integrations', label: 'Integrations', icon: Plug },
      { href: '/onboarding', label: 'Onboarding Tour', icon: Activity },
      { href: '/showcase', label: 'Showcase', icon: Layers },
      { href: '/engineering', label: 'Engineering', icon: Settings },
      { href: '/help', label: 'Help Center', icon: FileText },
      { href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const COMMAND_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((i) => ({ href: i.href, label: i.label, group: g.group })),
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const { user, workspaces, activeWorkspaceId, setActiveWorkspace, theme, toggleTheme, logout } =
    useAuthStore();

  const confirmLogout = () => {
    setLogoutConfirmOpen(false);
    logout();
    router.push('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight">TraceMind</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Incident Forensics
            </div>
          </div>
        </Link>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="rounded p-1 text-muted-foreground hover:bg-muted lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-border p-3">
        <AppSelect
          label="Workspace"
          ariaLabel="Active workspace"
          size="sm"
          value={activeWorkspaceId ?? ''}
          onChange={setActiveWorkspace}
          options={workspaces.map((ws) => ({
            value: ws.id,
            label: `${ws.name} (${ws.role})`,
          }))}
        />
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-4 overflow-y-auto p-3">
        {NAV_GROUPS.map((grp) => (
          <div key={grp.group}>
            <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {grp.group}
            </div>
            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-primary/15 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <div className="mb-2 flex items-center gap-2.5 px-1">
          <UserSilhouette className="h-8 w-8 shrink-0" />
          <div className="min-w-0 flex-1 text-xs">
            <div className="truncate font-medium">{user?.name ?? 'Engineer'}</div>
            <div className="truncate text-[11px] text-muted-foreground">{user?.email}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Rail */}
      <aside className="hidden w-64 shrink-0 border-r border-border lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-border">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-border bg-card/60 px-4 py-2.5 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <CommandMenu items={COMMAND_ITEMS} />
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/logs"
              className="rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
            >
              + Ingest / Simulate
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-md border border-border p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-5 sm:p-6">{children}</main>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={confirmLogout}
        title="Sign out of TraceMind?"
        description="Your active session will be ended and you will need to sign in again to access this workspace."
        confirmLabel="Sign out"
      />
    </div>
  );
}
