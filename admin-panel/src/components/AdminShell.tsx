'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ScanFace,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { signOutAdmin } from '@/app/login/actions';
import type { AdminProfile } from '@/lib/auth/adminRoles';

interface AdminShellProps {
  admin: AdminProfile;
  children: React.ReactNode;
}

const ACTIVE_LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/classes', label: 'Classes', icon: BookOpen },
  { href: '/geofencing', label: 'Geofencing', icon: MapPin },
  { href: '/schedules', label: 'Schedules', icon: CalendarClock },
  { href: '/students', label: 'Students', icon: Users },
  { href: '/attendance', label: 'Attendance', icon: ClipboardCheck },
  { href: '/faces', label: 'Face Profiles', icon: ScanFace },
  { href: '/system', label: 'System Status', icon: Activity },
];

function SidebarContent({
  admin,
  pathname,
  onNavigate,
}: {
  admin: AdminProfile;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1664e8] text-white">
            <ScanFace className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-slate-900">
              <span className="text-[#1664e8]">Face</span>Sync
            </p>
            <p className="text-xs font-medium text-slate-500">Admin Panel</p>
          </div>
        </div>
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav className="flex-1 space-y-1 p-4" aria-label="Admin navigation">
        {ACTIVE_LINKS.map(item => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-[#edf4ff] text-[#1664e8]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="mb-3 rounded-xl bg-slate-50 px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-slate-900">
            {admin.fullName}
          </p>
          <p className="truncate text-xs text-slate-500">{admin.email}</p>
        </div>
        <form action={signOutAdmin}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#f5f7fb]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent admin={admin} pathname={pathname} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-900/40"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] border-r border-slate-200 bg-white shadow-xl">
            <SidebarContent
              admin={admin}
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-[#edf4ff] px-3 py-1 text-xs font-semibold text-[#1664e8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'} Verified
            </span>
          </div>

          <span className="hidden truncate text-xs text-slate-500 sm:inline">
            {admin.email}
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
