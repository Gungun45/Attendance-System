'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Power,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  toggleStudentActiveAction,
  updateStudentFaceStatusAction,
} from '@/app/(protected)/students/actions';
import type { FaceRegistrationStatus } from '@/lib/supabase/types';

export interface StudentDetailActionsProps {
  studentId: string;
  initialIsActive: boolean;
  initialFaceStatus: FaceRegistrationStatus;
}

export function StudentDetailActions({
  studentId,
  initialIsActive,
  initialFaceStatus,
}: StudentDetailActionsProps) {
  const [isActive, setIsActive] = useState(initialIsActive);
  const [faceStatus, setFaceStatus] =
    useState<FaceRegistrationStatus>(initialFaceStatus);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleToggleActive = async () => {
    const next = !isActive;
    setBusyAction('active');
    setFeedback(null);
    const res = await toggleStudentActiveAction(studentId, next);
    setBusyAction(null);
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Action failed.' });
      return;
    }
    setIsActive(next);
    setFeedback({
      tone: 'success',
      message: next
        ? 'Student account activated.'
        : 'Student account deactivated. They cannot mark attendance while inactive.',
    });
  };

  const handleFaceStatus = async (status: FaceRegistrationStatus) => {
    setBusyAction(status);
    setFeedback(null);
    const res = await updateStudentFaceStatusAction(studentId, status);
    setBusyAction(null);
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Update failed.' });
      return;
    }
    setFaceStatus(status);
    setFeedback({
      tone: 'success',
      message:
        status === 'registered'
          ? 'Face registration marked as Verified.'
          : 'Face registration status reset to Not Registered.',
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleToggleActive}
          disabled={busyAction !== null}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
            isActive
              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
          }`}
        >
          {busyAction === 'active' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Power className="h-3.5 w-3.5" />
          )}
          {isActive ? 'Deactivate Account' : 'Activate Account'}
        </button>

        {faceStatus !== 'registered' ? (
          <button
            type="button"
            onClick={() => handleFaceStatus('registered')}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1664e8] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f4ec0] disabled:opacity-60"
          >
            {busyAction === 'registered' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            Approve Face Status
          </button>
        ) : null}

        {faceStatus !== 'not_registered' ? (
          <button
            type="button"
            onClick={() => handleFaceStatus('not_registered')}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {busyAction === 'not_registered' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5" />
            )}
            Reset Face Status
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}
    </div>
  );
}
