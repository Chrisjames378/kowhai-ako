import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  MessageSquare,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { NZ_CURRICULUM_MODULES } from '../data/nzCurriculum';
import { clampDailyGoalHours, isValidHttpUrl } from '../lib/firestoreService';
import type {
  Achievement,
  ActiveView,
  CurriculumModule,
  EarnedAchievement,
  Family,
  FamilyProfile,
  StudyLog,
  StudyResource,
  UserAccount,
} from '../types/homeschool';
import { AchievementIcon } from './AchievementIcon';
import { DailyGoalRing, getLocalTodayDate } from './DailyGoalRing';
import { StudyTimerCard } from './StudyTimerCard';

interface OverviewDashboardProps {
  account: UserAccount;
  family: Family | null;
  profiles: FamilyProfile[];
  activeProfile: FamilyProfile;
  onSelectProfile: (profileId: string) => void;
  onOpenAddProfile: () => void;
  logs: StudyLog[];
  resources: StudyResource[];
  achievements: Achievement[];
  earnedAchievements: EarnedAchievement[];
  selectedModuleId: string;
  onSelectModule: (moduleId: string) => void;
  onFinishTimer: (minutes: number, module: CurriculumModule) => void;
  onOpenManualLog: () => void;
  onVerifyLog: (log: StudyLog) => Promise<void>;
  onUpdateDailyGoal: (profileId: string, hours: number) => Promise<void>;
  onAskMentor: (module: CurriculumModule) => void;
  onNavigate: (view: ActiveView) => void;
  onOpenResourcesForModule: (moduleId: string) => void;
  autoStartSignal: number;
}

export function OverviewDashboard({
  account,
  family,
  profiles,
  activeProfile,
  onSelectProfile,
  onOpenAddProfile,
  logs,
  resources,
  achievements,
  earnedAchievements,
  selectedModuleId,
  onSelectModule,
  onFinishTimer,
  onOpenManualLog,
  onVerifyLog,
  onUpdateDailyGoal,
  onAskMentor,
  onNavigate,
  onOpenResourcesForModule,
  autoStartSignal,
}: OverviewDashboardProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [heroBroken, setHeroBroken] = useState(false);

  const profileLogs = logs.filter((l) => l.studentProfileId === activeProfile.id);
  const profileEarned = earnedAchievements.filter(
    (e) => e.studentProfileId === activeProfile.id
  );
  const earnedIds = new Set(profileEarned.map((e) => e.achievementId));

  const todayDate = getLocalTodayDate();
  const todayMinutes = profileLogs
    .filter((l) => l.date === todayDate)
    .reduce((acc, l) => acc + l.durationMinutes, 0);

  const totalMinutes = profileLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
  const verifiedMinutes = profileLogs
    .filter((l) => l.status === 'Parent Verified')
    .reduce((acc, l) => acc + l.durationMinutes, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const verifiedHours = (verifiedMinutes / 60).toFixed(1);
  const activeModulesCount = new Set(profileLogs.map((l) => l.moduleId)).size;
  const pendingReviewLogs = logs.filter((l) => l.status === 'Completed');

  const selectedModule =
    NZ_CURRICULUM_MODULES.find((m) => m.id === selectedModuleId) || NZ_CURRICULUM_MODULES[0];
  const moduleResources = resources.filter((r) => r.moduleId === selectedModule.id);

  function copyFamilyCode() {
    navigator.clipboard?.writeText(account.familyId).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  }

  async function handleVerify(log: StudyLog) {
    setVerifyingId(log.id);
    try {
      await onVerifyLog(log);
    } finally {
      setVerifyingId(null);
    }
  }

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Workspace Toolbar (Placed cleanly below header per Top Bar Contract) */}
      <section className="bg-white border border-[#E2E8E5] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-[#4A5A53]">
            <span>Active Learner</span>
            <select
              value={activeProfile.id}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold text-[#111C18] bg-[#F7F8F7] border border-[#D4DDD8] rounded-lg focus:outline-none focus:border-[#0E6B4E]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.role} · {p.yearLevel})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onOpenAddProfile}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#0E6B4E] hover:bg-[#EEF2F0] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Learner</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A5A53]">
          <span>
            {family?.familyName || 'Whānau'} · Code:{' '}
            <strong className="font-mono text-[#111C18]">{account.familyId}</strong>
          </span>
          <button
            type="button"
            onClick={copyFamilyCode}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedCode ? <Check className="w-3 h-3 text-[#0E6B4E]" /> : <Copy className="w-3 h-3" />}
            <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Dashboard Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Main Stage */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E2E8E5] rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
            <div className="sm:col-span-7 p-7 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#0E6B4E]">
                  Kia ora, {activeProfile.fullName} · {activeProfile.yearLevel}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111C18] leading-tight text-balance">
                  Ready for today&apos;s Aotearoa mahi
                </h1>
                <p className="text-sm text-[#4A5A53] leading-relaxed">
                  Focus module: <span className="font-medium text-[#111C18]">{selectedModule.title}</span>.
                  Start your live timer or check in with your Socratic AI mentor when you hit a
                  tricky step.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onAskMentor(selectedModule)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ask AI Mentor</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenManualLog}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#111C18] bg-[#EEF2F0] hover:bg-[#E2E8E5] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Clock3 className="w-3.5 h-3.5" />
                  <span>Log Offline Study</span>
                </button>
              </div>
            </div>

            <div className="sm:col-span-5 min-h-[200px] bg-[#16241E]">
              {!heroBroken ? (
                <img
                  src="/src/assets/images/hero_aotearoa_study_1796039098546.jpg"
                  alt="Study desk overlooking native New Zealand forest"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroBroken(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-xs text-[#C5D1CB]">
                  Te Mātaiaho Phase 4 Workspace
                </div>
              )}
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#5B6B64]">Total Hours</p>
              <p className="font-mono text-2xl font-semibold text-[#111C18] tabular-nums">
                {totalHours} hrs
              </p>
            </div>
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#5B6B64]">Parent Verified</p>
              <p className="font-mono text-2xl font-semibold text-[#0E6B4E] tabular-nums">
                {verifiedHours} hrs
              </p>
            </div>
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#5B6B64]">Modules Active</p>
              <p className="font-mono text-2xl font-semibold text-[#111C18] tabular-nums">
                {activeModulesCount} / {NZ_CURRICULUM_MODULES.length}
              </p>
            </div>
            <div className="bg-white border border-[#E2E8E5] rounded-xl p-5 space-y-1">
              <p className="text-xs text-[#5B6B64]">Study Streak</p>
              <p className="font-mono text-2xl font-semibold text-[#111C18] tabular-nums">
                {activeProfile.studyStreak || 0} {activeProfile.studyStreak === 1 ? 'day' : 'days'}
              </p>
            </div>
          </div>

          {/* Earned Achievement Badges */}
          <section className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111C18]">
                  Earned Achievement Badges
                </h2>
                <p className="text-xs text-[#4A5A53]">
                  Badges unlock automatically as study logs are marked Parent Verified.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#0E6B4E] font-semibold">
                {profileEarned.length} / {achievements.length} earned
              </span>
            </div>

            {profileEarned.length === 0 ? (
              <div className="py-5 px-4 border border-dashed border-[#D4DDD8] rounded-xl text-center space-y-1">
                <p className="text-sm font-medium text-[#111C18]">
                  No badges unlocked yet for {activeProfile.fullName}
                </p>
                <p className="text-xs text-[#4A5A53]">
                  Complete a study session and ask a parent to verify it to unlock your first badge.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {profileEarned.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex items-start gap-3 p-3.5 bg-[#F7F8F7] border border-[#0E6B4E]/25 rounded-xl"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#0E6B4E] text-white flex items-center justify-center shrink-0">
                      <AchievementIcon name={badge.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#111C18] truncate">{badge.title}</p>
                      <p className="text-xs text-[#4A5A53] leading-snug">{badge.criteria}</p>
                      <p className="text-[11px] font-mono tabular-nums text-[#0E6B4E]">
                        Earned {badge.earnedDate}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {achievements.some((a) => !earnedIds.has(a.id)) && (
              <div className="pt-3 border-t border-[#E2E8E5] space-y-2">
                <p className="text-xs font-medium text-[#5B6B64]">Next Milestones</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {achievements
                    .filter((a) => !earnedIds.has(a.id))
                    .slice(0, 4)
                    .map((ach) => (
                      <div
                        key={ach.id}
                        className="flex items-center gap-2.5 px-3 py-2 border border-[#E2E8E5] rounded-lg text-xs text-[#5B6B64]"
                      >
                        <AchievementIcon name={ach.icon} className="w-3.5 h-3.5 shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-[#111C18] truncate">{ach.title}</p>
                          <p className="text-[11px] truncate">{ach.criteria}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </section>

          {/* Parent Verification Queue (when Completed logs exist) */}
          {account.role === 'Parent' && pendingReviewLogs.length > 0 && (
            <div className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#111C18]">
                    Awaiting Parent Verification
                  </h2>
                  <p className="text-xs text-[#4A5A53]">
                    Verifying locks a completed study session into the official MoE regularity record.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('parent')}
                  className="text-xs font-medium text-[#0E6B4E] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Open Parent Hub
                </button>
              </div>

              <div className="divide-y divide-[#E2E8E5]">
                {pendingReviewLogs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs text-[#5B6B64]">
                        {log.studentName} · {log.subject} · {log.date} ·{' '}
                        <span className="font-mono tabular-nums">{log.durationMinutes} min</span>
                      </p>
                      <p className="text-sm font-medium text-[#111C18]">{log.moduleTitle}</p>
                      {log.reflectionNotes && (
                        <p className="text-xs text-[#4A5A53] line-clamp-1">{log.reflectionNotes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVerify(log)}
                      disabled={verifyingId === log.id}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0E6B4E] hover:bg-[#09523B] disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{verifyingId === log.id ? 'Verifying...' : 'Parent Verify'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Study Logs */}
          <div className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-[#111C18]">
                Recent Study Logs
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('logs')}
                className="text-xs font-medium text-[#0E6B4E] hover:underline cursor-pointer whitespace-nowrap"
              >
                View All Logs
              </button>
            </div>

            {profileLogs.length === 0 ? (
              <div className="py-8 text-center space-y-2 border border-dashed border-[#D4DDD8] rounded-xl">
                <p className="text-sm font-medium text-[#111C18]">
                  No study sessions logged yet for {activeProfile.fullName}
                </p>
                <p className="text-xs text-[#4A5A53]">
                  Press Start on the Live Study Timer or add an offline study session to begin.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8E5]">
                {profileLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="py-3.5 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-[#5B6B64]">
                        {log.date} · {log.subject} ·{' '}
                        <span className="font-mono tabular-nums">{log.durationMinutes} min</span>
                      </p>
                      <p className="text-sm font-medium text-[#111C18]">{log.moduleTitle}</p>
                      {log.reflectionNotes && (
                        <p className="text-xs text-[#4A5A53] line-clamp-2">{log.reflectionNotes}</p>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 ${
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
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Daily Study Goal Ring + Live Study Timer + Module Quick Facts & Resources */}
        <aside className="lg:col-span-4 space-y-6">
          <DailyGoalRing
            learnerName={activeProfile.fullName}
            todayMinutes={todayMinutes}
            goalHours={clampDailyGoalHours(activeProfile.dailyGoalHours)}
            canEditGoal={account.role === 'Parent' || activeProfile.ownerUid === account.uid}
            onSaveGoal={(hours) => onUpdateDailyGoal(activeProfile.id, hours)}
          />

          <StudyTimerCard
            selectedModuleId={selectedModuleId}
            onSelectModule={onSelectModule}
            onFinishSession={onFinishTimer}
            autoStartSignal={autoStartSignal}
          />

          <div className="bg-white border border-[#E2E8E5] rounded-2xl p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-xs text-[#5B6B64]">
                {selectedModule.subject} · {selectedModule.nzAlignment}
              </p>
              <h3 className="text-base font-semibold text-[#111C18]">{selectedModule.title}</h3>
            </div>
            <p className="text-xs text-[#4A5A53] leading-relaxed">{selectedModule.description}</p>

            <div className="pt-3 border-t border-[#E2E8E5] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#111C18]">
                  Module Study Resources ({moduleResources.length})
                </span>
                <button
                  type="button"
                  onClick={() => onOpenResourcesForModule(selectedModule.id)}
                  className="font-medium text-[#0E6B4E] hover:underline cursor-pointer"
                >
                  {account.role === 'Parent' ? 'Manage Resources' : 'All Resources'}
                </button>
              </div>

              {moduleResources.length === 0 ? (
                <p className="text-xs text-[#5B6B64]">
                  No external PDFs, links, or videos linked to this module yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8E5]">
                  {moduleResources.slice(0, 3).map((res) => (
                    <a
                      key={res.id}
                      href={isValidHttpUrl(res.url) ? res.url : '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 flex items-center justify-between gap-2 text-xs hover:text-[#0E6B4E] transition-colors"
                    >
                      <span className="truncate font-medium text-[#111C18]">
                        {res.title}{' '}
                        <span className="text-[#5B6B64] font-normal">· {res.resourceType}</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#0E6B4E]" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#E2E8E5] flex items-center justify-between text-xs">
              <span className="text-[#5B6B64]">
                Estimated: <span className="font-mono tabular-nums">{selectedModule.estimatedHours} hrs</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('curriculum')}
                className="font-medium text-[#0E6B4E] hover:underline cursor-pointer"
              >
                Browse All 11 Modules
              </button>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
