import { AlertCircle, CheckCircle2, Database, ShieldCheck } from 'lucide-react';
import { checkSupabaseConnection } from '@/lib/supabase/health';

export const dynamic = 'force-dynamic';

export default async function SystemStatusPage() {
  const health = await checkSupabaseConnection();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Status</h1>
          <p className="mt-1 text-sm text-slate-500">
            Authenticated Supabase connectivity check across all 6 existing
            tables.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            health.connected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {health.connected ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5" />
          )}
          {health.connected ? 'Supabase Connected' : 'Connection Issue'}
        </span>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Supabase Auth
            </p>
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {health.authReachable ? 'Reachable' : 'Unavailable'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Reachable Tables
            </p>
            <Database className="h-5 w-5 text-[#1664e8]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {health.tables.filter(t => t.reachable).length} /{' '}
            {health.tables.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Project Endpoint
          </p>
          <p className="mt-2 truncate font-mono text-sm font-semibold text-slate-900">
            {health.projectUrl ?? 'Not configured'}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3">Table</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Visible Rows (Admin)</th>
                <th className="px-6 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {health.tables.map(row => (
                <tr key={row.table}>
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-900">
                    public.{row.table}
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        row.reachable
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      {row.reachable ? 'OK' : 'Error'}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-slate-700">
                    {row.rlsProtectedCount ?? '—'}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">
                    {row.statusNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
