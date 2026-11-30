import {
  ArrowUpRight,
  Check,
  FileText,
  MessageSquare,
  Plus,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ACHIEVEMENT_ICON_NAMES } from '../data/achievements';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import { clampDailyGoalHours } from '../lib/firestoreService';
import type {
  Achievement,
  AchievementMetricType,
  ActiveView,
  CurriculumModule,
  EarnedAchievement,
  FamilyProfile,
  NZSubject,
  ResourceType,
  StudyLog,
  StudyResource,
  TutorSession,
} from '../types/homeschool';
import { NZ_SUBJECTS } from '../types/homeschool';
import { AchievementIcon } from './AchievementIcon';
import { getLocalTodayDate } from './DailyGoalRing';
import { ResourcesSection } from './ResourcesSection';

interface ParentDashboardProps {
  familyName: string;
  isParentAccount: boolean;
  profiles: FamilyProfile[];
  logs: StudyLog[];
  resources: StudyResource[];
  sessions: TutorSession[];
  achievements: Achievement[];
  earnedAchievements: EarnedAchievement[];
  onVerifyLog: (log: StudyLog) => Promise<void>;
  onUpdateDailyGoal: (profileId: string, hours: number) => Promise<void>;
  onCreateResource: (payload: {
    module: CurriculumModule;
    title: string;
    resourceType: ResourceType;
    url: string;
    notes: string;
  }) => Promise<void>;
  onDeleteResource: (resourceId: string) => Promise<void>;
  onOpenSession: (sessionId: string) => void;
  onNavigate: (view: ActiveView) => void;
  onCreateAchievement: (payload: {
    title: string;
    icon: string;
    criteria: string;
    metricType: AchievementMetricType;
    threshold: number;
    subjectFilter?: NZSubject;
  }) => Promise<void>;
}

const SUBJECT_BAR_COLORS: Record<NZSubject, string> = {
  Maths: '#0E6B4E',
  English: '#0284C7',
  Science: '#15803D',
  'Social Sciences': '#B45309',
  'Te Reo Māori': '#0F766E',
  'Digital & Trades': '#334155',
};

function getLast30DayDates(): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    days.push(`${y}-${m}-${day}`);
  }
  return days;
}

export function ParentDashboard({
  familyName,
  isParentAccount,
  profiles,
  logs,
  resources,
  sessions,
  achievements,
  earnedAchievements,
  onVerifyLog,
  onUpdateDailyGoal,
  onCreateResource,
  onDeleteResource,
  onOpenSession,
  onNavigate,
  onCreateAchievement,
}: ParentDashboardProps) {
  const [learnerFilter, setLearnerFilter] = useState<string>('ALL');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [showNewAch, setShowNewAch] = useState(false);
  const [goalDrafts, setGoalDrafts] = useState<Record<string, number>>({});
  const [savingGoalId, setSavingGoalId] = useState<string | null>(null);
  const [savedGoalId, setSavedGoalId] = useState<string | null>(null);

  // Custom achievement form state
  const [achTitle, setAchTitle] = useState('');
  const [achIcon, setAchIcon] = useState<string>('Award');
  const [achMetric, setAchMetric] = useState<AchievementMetricType>('verified_hours_total');
  const [achThreshold, setAchThreshold] = useState<number>(10);
  const [achSubject, setAchSubject] = useState<NZSubject>('Maths');
  const [achCriteria, setAchCriteria] = useState('');
  const [savingAch, setSavingAch] = useState(false);

  const todayDate = getLocalTodayDate();

  const studentProfiles = useMemo(
    () => profiles.filter((p) => p.role === 'Student'),
    [profiles]
  );

  const goalTargetProfiles = studentProfiles.length > 0 ? studentProfiles : profiles;

  const scopedLogs = useMemo(() => {
    if (learnerFilter === 'ALL') return logs;
    return logs.filter((l) => l.studentProfileId === learnerFilter);
  }, [logs, learnerFilter]);

  const scopedSessions = useMemo(() => {
    const list =
      learnerFilter === 'ALL'
        ? sessions
        : sessions.filter((s) => s.studentProfileId === learnerFilter);
    return [...list].sort((a, b) => {
      const at = (a.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      const bt = (b.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
      return bt - at;
    });
  }, [sessions, learnerFilter]);

  const scopedEarned = useMemo(() => {
    if (learnerFilter === 'ALL') return earnedAchievements;
    return earnedAchievements.filter((e) => e.studentProfileId === learnerFilter);
  }, [earnedAchievements, learnerFilter]);

  const last30Dates = useMemo(() => getLast30DayDates(), []);
  const cutoffDate = last30Dates[0];

  const logsLast30 = useMemo(
    () => scopedLogs.filter((l) => l.date >= cutoffDate),
    [scopedLogs, cutoffDate]
  );

  const totalMinutes30 = logsLast30.reduce((sum, l) => sum + l.durationMinutes, 0);
  const verifiedMinutesAll = scopedLogs
    .filter((l) => l.status === 'Parent Verified')
    .reduce((sum, l) => sum + l.durationMinutes, 0);
  const pendingReviewLogs = scopedLogs.filter((l) => l.status === 'Completed');

  // Subject breakdown over the last 30 days
  const subjectStats30 = useMemo(() => {
    const rows = NZ_SUBJECTS.map((subject) => {
      const subjLogs = logsLast30.filter((l) => l.subject === subject);
      const totalMins = subjLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
      const verifiedMins = subjLogs
        .filter((l) => l.status === 'Parent Verified')
        .reduce((sum, l) => sum + l.durationMinutes, 0);
      return {
        subject,
        totalHours: Number((totalMins / 60).toFixed(1)),
        verifiedHours: Number((verifiedMins / 60).toFixed(1)),
        totalMins,
        sessionCount: subjLogs.length,
      };
    });
    const maxMins = Math.max(60, ...rows.map((r) => r.totalMins));
    return { rows, maxMins };
  }, [logsLast30]);

  // Daily study minutes over the last 30 days
  const dailySeries30 = useMemo(() => {
    const map = new Map<string, { totalMins: number; bySubject: Record<string, number> }>();
    for (const d of last30Dates) {
      map.set(d, { totalMins: 0, bySubject: {} });
    }
    for (const l of logsLast30) {
      const entry = map.get(l.date);
      if (entry) {
        entry.totalMins += l.durationMinutes;
        entry.bySubject[l.subject] = (entry.bySubject[l.subject] || 0) + l.durationMinutes;
      }
    }
    const items = last30Dates.map((date) => ({
      date,
      ...map.get(date)!,
    }));
    const maxDailyMins = Math.max(60, ...items.map((i) => i.totalMins));
    return { items, maxDailyMins };
  }, [last30Dates, logsLast30]);

  // Module progress aggregation across all Study_Logs
  const moduleProgress = useMemo(() => {
    return NZ_CURRICULUM_MODULES.map((mod) => {
      const modLogs = scopedLogs.filter((l) => l.moduleId === mod.id);
      const totalMins = modLogs.reduce((sum, l) => sum + l.durationMinutes, 0);
      const verifiedMins = modLogs
        .filter((l) => l.status === 'Parent Verified')
        .reduce((sum, l) => sum + l.durationMinutes, 0);
      const totalHours = Number((totalMins / 60).toFixed(1));
      const verifiedHours = Number((verifiedMins / 60).toFixed(1));
      const totalPct = Math.min(100, Math.round((totalHours / mod.estimatedHours) * 100));
      const verifiedPct = Math.min(100, Math.round((verifiedHours / mod.estimatedHours) * 100));
      const latestDate = modLogs[0]?.date || null;
      return {
        module: mod,
        sessions: modLogs.length,
        totalHours,
        verifiedHours,
        totalPct,
        verifiedPct,
        latestDate,
      };
    });
  }, [scopedLogs]);

  async function handleVerify(log: StudyLog) {
    setVerifyingId(log.id);
    try {
      await onVerifyLog(log);
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleSaveStudentGoal(profile: FamilyProfile) {
    const val = clampDailyGoalHours(goalDrafts[profile.id] ?? profile.dailyGoalHours);
    setSavingGoalId(profile.id);
    try {
      await onUpdateDailyGoal(profile.id, val);
      setSavedGoalId(profile.id);
      window.setTimeout(() => setSavedGoalId(null), 2000);
    } finally {
      setSavingGoalId(null);
    }
  }

  async function handleCreateAch(e: React.FormEvent) {
    e.preventDefault();
    if (!achTitle.trim()) return;
    setSavingAch(true);
    try {
      const autoCriteria =
        achCriteria.trim() ||
        (achMetric === 'verified_logs_count'
          ? `Complete ${achThreshold} Parent Verified study logs`
          : achMetric === 'verified_hours_total'
          ? `Accumulate ${achThreshold} hours of Parent Verified study`
          : achMetric === 'distinct_subjects_verified'
          ? `Log verified study across ${achThreshold} distinct NZ subjects`
          : `Complete ${achThreshold} Parent Verified hours in ${achSubject}`);

      await onCreateAchievement({
        title: achTitle,
        icon: achIcon,
        criteria: autoCriteria,
        metricType: achMetric,
        threshold: achThreshold,
        subjectFilter: achMetric === 'subject_verified_hours' ? achSubject : undefined,
      });
      setAchTitle('');
      setAchCriteria('');
      setShowNewAch(false);
    } finally {
      setSavingAch(false);
    }
  }

  const activeDayDetail =
    dailySeries30.items.find((d) => d.date === hoveredDay) ||
    dailySeries30.items[dailySeries30.items.length - 1];

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Controls */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0E6B4E]">
            {familyName} · Parent &amp; Supervisor Oversight
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C18] mt-1">
            Parent Dashboard
          </h1>
          <p className="text-sm text-[#4A5A53] mt-1">
            Monitor 30-day subject balance, curriculum module completion, recent AI mentoring, and
            study log verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#4A5A53]">
            <span>Learner</span>
            <select
              value={learnerFilter}
              onChange={(e) => setLearnerFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold text-[#111C18] bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
            >
              <option value="ALL">All Learners ({profiles.length})</option>
              {(studentProfiles.length > 0 ? studentProfiles : profiles).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.yearLevel})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onNavigate('report')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>MoE Compliance Report</span>
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#5B6B64]">Last 30 Days Study</p>
          <p className="font-mono text-2xl font-semibold text-[#111C18] tabular-nums">
            {(totalMinutes30 / 60).toFixed(1)} hrs
          </p>
          <p className="text-xs text-[#5B6B64] font-mono tabular-nums">
            {logsLast30.length} sessions
          </p>
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#5B6B64]">Total Parent Verified</p>
          <p className="font-mono text-2xl font-semibold text-[#0E6B4E] tabular-nums">
            {(verifiedMinutesAll / 60).toFixed(1)} hrs
          </p>
          <p className="text-xs text-[#5B6B64] font-mono tabular-nums">
            {scopedLogs.filter((l) => l.status === 'Parent Verified').length} verified logs
          </p>
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#5B6B64]">Awaiting Verification</p>
          <p className="font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
            {pendingReviewLogs.length}
          </p>
          <p className="text-xs text-[#5B6B64]">Completed logs ready to sign off</p>
        </div>

        <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
          <p className="text-xs text-[#5B6B64]">Badges Earned</p>
          <p className="font-mono text-2xl font-semibold text-[#111C18] tabular-nums">
            {scopedEarned.length} / {achievements.length || 7}
          </p>
          <p className="text-xs text-[#5B6B64]">Unlocked via verified mahi</p>
        </div>
      </section>

      {/* 30-Day Subject & Daily Visualizations */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Chart 1: Time Spent Per Subject (Last 30 Days) */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#111C18]">
                Time Spent Per Subject (Last 30 Days)
              </h2>
              <p className="text-xs text-[#4A5A53] mt-0.5">
                Solid bar shows Parent Verified hours; subtle track shows total logged hours.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#5B6B64] whitespace-nowrap">
              {cutoffDate} – {last30Dates[29]}
            </span>
          </div>

          <div className="space-y-4">
            {subjectStats30.rows.map((row) => {
              const totalWidth = Math.round((row.totalMins / subjectStats30.maxMins) * 100);
              const verifiedMins = row.verifiedHours * 60;
              const verifiedWidth = Math.round((verifiedMins / subjectStats30.maxMins) * 100);
              const color = SUBJECT_BAR_COLORS[row.subject];

              return (
                <div key={row.subject} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#111C18]">{row.subject}</span>
                    <span className="font-mono tabular-nums text-[#4A5A53]">
                      {row.totalHours} hrs ({row.verifiedHours} verified · {row.sessionCount} logs)
                    </span>
                  </div>
                  <div className="h-3 bg-[#EEF2F0] rounded-md overflow-hidden relative">
                    <div
                      className="h-full rounded-md opacity-35 transition-all"
                      style={{ width: `${totalWidth}%`, backgroundColor: color }}
                    />
                    <div
                      className="h-full rounded-md absolute inset-y-0 left-0 transition-all"
                      style={{ width: `${verifiedWidth}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Daily Study Minutes Over Last 30 Days */}
        <div className="lg:col-span-6 bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#111C18]">
                Daily Study Cadence (30-Day Window)
              </h2>
              <p className="text-xs text-[#4A5A53] mt-0.5">
                Hover or tap any day to inspect total minutes and subjects studied.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-mono tabular-nums font-semibold text-[#111C18]">
                {activeDayDetail.date}
              </p>
              <p className="text-xs font-mono tabular-nums text-[#0E6B4E]">
                {activeDayDetail.totalMins} min
              </p>
            </div>
          </div>

          <div className="pt-2">
            <div
              role="img"
              aria-label="Bar chart of daily study minutes over the past 30 days"
              className="h-44 flex items-end gap-1 border-b border-[#E2E8E5] pb-2"
            >
              {dailySeries30.items.map((item) => {
                const heightPct =
                  item.totalMins > 0
                    ? Math.max(8, Math.round((item.totalMins / dailySeries30.maxDailyMins) * 100))
                    : 4;
                const isSelected = activeDayDetail.date === item.date;

                return (
                  <button
                    key={item.date}
                    type="button"
                    onMouseEnter={() => setHoveredDay(item.date)}
                    onFocus={() => setHoveredDay(item.date)}
                    onClick={() => setHoveredDay(item.date)}
                    title={`${item.date}: ${item.totalMins} min`}
                    className="flex-1 h-full flex items-end justify-center group cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`w-full rounded-t transition-colors ${
                        item.totalMins === 0
                          ? 'bg-[#EEF2F0]'
                          : isSelected
                          ? 'bg-[#0E6B4E]'
                          : 'bg-[#0E6B4E]/60 group-hover:bg-[#0E6B4E]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#5B6B64] pt-2">
              <span>{last30Dates[0]}</span>
              <span>{last30Dates[14]}</span>
              <span>{last30Dates[29]}</span>
            </div>
          </div>

          <div className="bg-[#F7F8F7] border border-[#E2E8E5] rounded-xl px-4 py-3 text-xs text-[#4A5A53] flex flex-wrap items-center justify-between gap-2">
            <span>
              Day breakdown ({activeDayDetail.date}):{' '}
              {Object.keys(activeDayDetail.bySubject).length === 0
                ? 'No study sessions recorded'
                : Object.entries(activeDayDetail.bySubject)
                    .map(([subj, mins]) => `${subj} ${mins}m`)
                    .join(' · ')}
            </span>
          </div>
        </div>
      </section>

      {/* Curriculum Module Progress + Recent AI Tutor Sessions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Module Progress Bars */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#111C18]">
                Curriculum Module Progress
              </h2>
              <p className="text-xs text-[#4A5A53] mt-0.5">
                Aggregated from all Study Logs against Te Mātaiaho / NCEA estimated module hours.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('curriculum')}
              className="text-xs font-medium text-[#0E6B4E] hover:underline cursor-pointer whitespace-nowrap"
            >
              Open Curriculum
            </button>
          </div>

          <div className="divide-y divide-[#E2E8E5]">
            {moduleProgress.map((item) => (
              <div key={item.module.id} className="py-3.5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div>
                    <p className="text-xs text-[#5B6B64]">
                      {item.module.subject} · {item.module.nzAlignment}
                    </p>
                    <p className="text-sm font-medium text-[#111C18]">{item.module.title}</p>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#111C18] shrink-0">
                    {item.totalHours} / {item.module.estimatedHours} hrs ({item.totalPct}%)
                  </div>
                </div>

                <div className="h-2 bg-[#EEF2F0] rounded-full overflow-hidden relative">
                  <div
                    className="h-full bg-[#0E6B4E]/30 rounded-full transition-all"
                    style={{ width: `${item.totalPct}%` }}
                  />
                  <div
                    className="h-full bg-[#0E6B4E] rounded-full absolute inset-y-0 left-0 transition-all"
                    style={{ width: `${item.verifiedPct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#5B6B64]">
                  <span>
                    Verified: <span className="font-mono tabular-nums">{item.verifiedHours} hrs</span> ·{' '}
                    <span className="font-mono tabular-nums">{item.sessions}</span>{' '}
                    {item.sessions === 1 ? 'session' : 'sessions'}
                  </span>
                  {item.latestDate && (
                    <span className="font-mono tabular-nums">Last active {item.latestDate}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Recent AI Tutor Sessions + Pending Verification Queue */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pending Parent Verification */}
          <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111C18]">
                  Pending Verification
                </h2>
                <p className="text-xs text-[#4A5A53]">
                  Verifying automatically checks and unlocks student Achievement badges.
                </p>
              </div>
            </div>

            {pendingReviewLogs.length === 0 ? (
              <p className="text-xs text-[#5B6B64] py-4 border border-dashed border-[#D4DDD8] rounded-xl text-center">
                All completed logs have been verified.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8E5]">
                {pendingReviewLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs text-[#5B6B64]">
                        {log.studentName} · {log.date} ·{' '}
                        <span className="font-mono tabular-nums">{log.durationMinutes}m</span>
                      </p>
                      <p className="text-xs font-semibold text-[#111C18] truncate">
                        {log.moduleTitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVerify(log)}
                      disabled={verifyingId === log.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{verifyingId === log.id ? 'Verifying...' : 'Verify'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent AI Tutor Sessions */}
          <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111C18]">
                  Recent AI Tutor Sessions
                </h2>
                <p className="text-xs text-[#4A5A53]">
                  Review recent Socratic mentoring threads across modules.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tutor')}
                className="text-xs font-medium text-[#0E6B4E] hover:underline cursor-pointer whitespace-nowrap"
              >
                AI Mentor
              </button>
            </div>

            {scopedSessions.length === 0 ? (
              <div className="py-6 text-center border border-dashed border-[#D4DDD8] rounded-xl space-y-2">
                <p className="text-xs text-[#5B6B64]">No AI tutoring sessions started yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('tutor')}
                  className="text-xs font-semibold text-[#0E6B4E] hover:underline cursor-pointer"
                >
                  Start a Mentoring Session
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8E5]">
                {scopedSessions.slice(0, 8).map((sess) => {
                  const learner = profiles.find((p) => p.id === sess.studentProfileId);
                  return (
                    <div
                      key={sess.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs text-[#5B6B64]">
                          {learner?.fullName || 'Learner'} · {sess.subject}
                        </p>
                        <p className="text-xs font-semibold text-[#111C18] truncate">
                          {sess.moduleTitle}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenSession(sess.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Open</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Family Achievement Criteria Manager */}
          <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111C18]">
                  Achievement Milestones
                </h2>
                <p className="text-xs text-[#4A5A53]">
                  Evaluated automatically whenever a Study Log is marked Parent Verified.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewAch((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0E6B4E] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg cursor-pointer whitespace-nowrap"
              >
                {showNewAch ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{showNewAch ? 'Cancel' : 'Add Milestone'}</span>
              </button>
            </div>

            {showNewAch && (
              <form
                onSubmit={handleCreateAch}
                className="bg-[#F7F8F7] border border-[#E2E8E5] rounded-xl p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#111C18]">Title</span>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={achTitle}
                      onChange={(e) => setAchTitle(e.target.value)}
                      placeholder="e.g. Digital Maker"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#111C18]">Icon</span>
                    <select
                      value={achIcon}
                      onChange={(e) => setAchIcon(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                    >
                      {ACHIEVEMENT_ICON_NAMES.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#111C18]">Rule Type</span>
                    <select
                      value={achMetric}
                      onChange={(e) => setAchMetric(e.target.value as AchievementMetricType)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                    >
                      <option value="verified_hours_total">Total Verified Hours</option>
                      <option value="verified_logs_count">Verified Logs Count</option>
                      <option value="subject_verified_hours">Subject Verified Hours</option>
                      <option value="distinct_subjects_verified">Distinct Subjects Verified</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#111C18]">Threshold</span>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      required
                      value={achThreshold}
                      onChange={(e) => setAchThreshold(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                    />
                  </label>
                </div>

                {achMetric === 'subject_verified_hours' && (
                  <label className="block space-y-1">
                    <span className="text-xs font-medium text-[#111C18]">Subject</span>
                    <select
                      value={achSubject}
                      onChange={(e) => setAchSubject(e.target.value as NZSubject)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                    >
                      {NZ_SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#111C18]">
                    Criteria Label <span className="text-[#6B7C74]">(optional)</span>
                  </span>
                  <input
                    type="text"
                    maxLength={300}
                    value={achCriteria}
                    onChange={(e) => setAchCriteria(e.target.value)}
                    placeholder="Auto-generated if left blank"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingAch}
                  className="w-full py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingAch ? 'Saving Milestone...' : 'Save Achievement'}
                </button>
              </form>
            )}

            <div className="divide-y divide-[#E2E8E5]">
              {achievements.map((ach) => (
                <div key={ach.id} className="py-2.5 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#EEF2F0] text-[#0E6B4E] flex items-center justify-center shrink-0">
                    <AchievementIcon name={ach.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111C18] truncate">{ach.title}</p>
                    <p className="text-[11px] text-[#5B6B64] truncate">{ach.criteria}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>

      {/* Daily Study Hour Goals per Student Profile */}
      <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-[#0E6B4E]" />
          <div>
            <h2 className="font-display text-lg font-semibold text-[#111C18]">
              Daily Study Hour Goals
            </h2>
            <p className="text-xs text-[#4A5A53]">
              Set daily target hours for each teen profile ({todayDate}). Progress displays live on
              their dashboard ring.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goalTargetProfiles.map((prof) => {
            const currentGoal = clampDailyGoalHours(prof.dailyGoalHours);
            const draft = goalDrafts[prof.id] ?? currentGoal;
            const todayMins = logs
              .filter((l) => l.studentProfileId === prof.id && l.date === todayDate)
              .reduce((acc, l) => acc + l.durationMinutes, 0);
            const todayHrs = todayMins / 60;
            const pct = Math.min(100, Math.round((todayHrs / currentGoal) * 100));

            return (
              <div
                key={prof.id}
                className="border border-[#E2E8E5] rounded-xl p-4 space-y-3 bg-[#F7F8F7]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#111C18]">{prof.fullName}</p>
                    <p className="text-xs text-[#5B6B64]">
                      {prof.role} · {prof.yearLevel}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#0E6B4E]">
                    {todayHrs.toFixed(1)} / {currentGoal.toFixed(1)} hrs ({pct}%)
                  </span>
                </div>

                <div className="h-1.5 bg-[#E2E8E5] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0E6B4E] rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <label className="flex-1 flex items-center gap-2 text-xs text-[#4A5A53]">
                    <span>Goal (hrs):</span>
                    <input
                      type="number"
                      min={0.5}
                      max={12}
                      step={0.5}
                      value={draft}
                      onChange={(e) =>
                        setGoalDrafts((prev) => ({
                          ...prev,
                          [prof.id]: Number(e.target.value),
                        }))
                      }
                      className="w-20 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => handleSaveStudentGoal(prof)}
                    disabled={savingGoalId === prof.id}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    {savedGoalId === prof.id && <Check className="w-3.5 h-3.5" />}
                    <span>
                      {savingGoalId === prof.id
                        ? 'Saving...'
                        : savedGoalId === prof.id
                        ? 'Saved'
                        : 'Save Goal'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Curriculum Study Resources Manager */}
      <ResourcesSection
        resources={resources}
        canManage={isParentAccount}
        onCreateResource={onCreateResource}
        onDeleteResource={onDeleteResource}
      />
    </main>
  );
}
