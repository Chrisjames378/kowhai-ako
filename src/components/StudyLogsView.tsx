import { CheckCircle2, Edit3, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FamilyProfile, LogStatus, NZSubject, StudyLog } from '../types/homeschool';
import { LOG_STATUSES, NZ_SUBJECTS } from '../types/homeschool';

interface StudyLogsViewProps {
  logs: StudyLog[];
  activeProfile: FamilyProfile;
  isParentAccount: boolean;
  onOpenManualLog: () => void;
  onEditLog: (log: StudyLog) => void;
  onVerifyLog: (log: StudyLog) => Promise<void>;
  onDeleteLog: (logId: string) => Promise<void>;
}

export function StudyLogsView({
  logs,
  activeProfile,
  isParentAccount,
  onOpenManualLog,
  onEditLog,
  onVerifyLog,
  onDeleteLog,
}: StudyLogsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | LogStatus>('All');
  const [subjectFilter, setSubjectFilter] = useState<'All' | NZSubject>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const profileLogs = logs.filter((l) => l.studentProfileId === activeProfile.id);
  const filtered = profileLogs.filter((l) => {
    if (statusFilter !== 'All' && l.status !== statusFilter) return false;
    if (subjectFilter !== 'All' && l.subject !== subjectFilter) return false;
    return true;
  });

  const totalMins = filtered.reduce((acc, l) => acc + l.durationMinutes, 0);

  async function handleVerify(log: StudyLog) {
    setBusyId(log.id);
    try {
      await onVerifyLog(log);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(logId: string) {
    setBusyId(logId);
    try {
      await onDeleteLog(logId);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0E6B4E]">
            {activeProfile.fullName} · {activeProfile.yearLevel}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C18] mt-1">
            Study Log Book
          </h1>
          <p className="text-sm text-[#4A5A53] mt-1">
            Review timed sessions, update reflections and evidence, and verify completed work for MoE
            compliance.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenManualLog}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] rounded-xl transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Log Offline Study</span>
        </button>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF2F0] rounded-xl">
          {(['All', ...LOG_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-[#111C18] shadow-sm'
                  : 'text-[#4A5A53] hover:text-[#111C18]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as 'All' | NZSubject)}
            aria-label="Filter by subject"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
          >
            <option value="All">All Subjects</option>
            {NZ_SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <span className="text-xs font-mono tabular-nums text-[#5B6B64]">
            {filtered.length} logs · {(totalMins / 60).toFixed(1)} hrs
          </span>
        </div>
      </div>

      {/* Logs List / Table */}
      <section className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-medium text-[#111C18]">No study logs match these filters</p>
            <p className="text-xs text-[#4A5A53]">
              Try clearing a filter or recording a new study session.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8E5]">
            {filtered.map((log) => {
              const isLocked = log.status === 'Parent Verified';
              return (
                <article
                  key={log.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <p className="text-xs text-[#5B6B64]">
                      <span className="font-mono tabular-nums">{log.date}</span> · {log.subject} ·{' '}
                      <span className="font-mono tabular-nums">{log.durationMinutes} min</span>
                      {log.verifiedByName ? ` · Verified by ${log.verifiedByName}` : ''}
                    </p>
                    <h2 className="text-base font-semibold text-[#111C18]">{log.moduleTitle}</h2>
                    {log.reflectionNotes && (
                      <p className="text-sm text-[#4A5A53] leading-relaxed">
                        {log.reflectionNotes}
                      </p>
                    )}
                    {log.evidenceFiles.length > 0 && (
                      <p className="text-xs text-[#5B6B64]">
                        Evidence: {log.evidenceFiles.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        log.status === 'Parent Verified'
                          ? 'text-[#0E6B4E]'
                          : log.status === 'Completed'
                          ? 'text-[#0284C7]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{log.status}</span>
                    </span>

                    {!isLocked && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditLog(log)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {isParentAccount && (
                          <button
                            type="button"
                            onClick={() => handleVerify(log)}
                            disabled={busyId === log.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>{busyId === log.id ? 'Verifying...' : 'Verify'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDelete(log.id)}
                          disabled={busyId === log.id}
                          aria-label="Delete study log"
                          className="p-2 text-[#5B6B64] hover:text-[#B91C1C] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
