'use client';

import { useActionState } from 'react';
import { AlertCircle, Loader2, Lock, Mail } from 'lucide-react';
import { signInAdmin, type LoginActionState } from '@/app/login/actions';

const INITIAL_STATE: LoginActionState = { error: null };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    signInAdmin,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-semibold text-slate-800"
        >
          Admin Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1664e8]" />
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="admin@campus.edu"
            className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-semibold text-slate-800"
        >
          Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1664e8]" />
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="Enter your password"
            className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1664e8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f4ec0] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Verifying admin access...
          </>
        ) : (
          'Sign In to Admin Panel'
        )}
      </button>
    </form>
  );
}
