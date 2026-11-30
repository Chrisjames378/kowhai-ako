import { onAuthStateChanged, type User } from 'firebase/auth';
import { Award, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AddProfileModal } from './components/AddProfileModal';
import { CurriculumExplorer } from './components/CurriculumExplorer';
import { LandingAuth } from './components/LandingAuth';
import { LogModal } from './components/LogModal';
import { MoeReportView } from './components/MoeReportView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { ParentDashboard } from './components/ParentDashboard';
import { SocraticTutor } from './components/SocraticTutor';
import { StudyLogsView } from './components/StudyLogsView';
import { TopNav } from './components/TopNav';
import { WhanauOnboarding } from './components/WhanauOnboarding';
import { NZ_CURRICULUM_MODULES } from './data/nzCurriculum';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import {
  addFamilyProfile,
  createCustomAchievement,
  createStudyLog,
  createStudyResource,
  createTutorSession,
  deleteStudyLog,
  deleteStudyResource,
  ensureDefaultAchievements,
  getUserAccount,
  subscribeAchievements,
  subscribeEarnedAchievements,
  subscribeFamily,
  subscribeFamilyProfiles,
  subscribeStudyLogs,
  subscribeStudyResources,
  subscribeTutorSessions,
  syncMemberAccessAcrossFamily,
  updateProfileDailyGoal,
  updateStudyLog,
  verifyStudyLogAndCheckAchievements,
} from './lib/firestoreService';
import type {
  Achievement,
  AchievementMetricType,
  ActiveView,
  CurriculumModule,
  EarnedAchievement,
  Family,
  FamilyProfile,
  NZSubject,
  ResourceType,
  StudyLog,
  StudyResource,
  TutorSession,
  UserAccount,
} from './types/homeschool';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [account, setAccount] = useState<UserAccount | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);

  const [family, setFamily] = useState<Family | null>(null);
  const [profiles, setProfiles] = useState<FamilyProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [logs, setLogs] = useState<StudyLog[]>([]);
  const [resources, setResources] = useState<StudyResource[]>([]);
  const [sessions, setSessions] = useState<TutorSession[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [earnedAchievements, setEarnedAchievements] = useState<EarnedAchievement[]>([]);
  const [unlockedToast, setUnlockedToast] = useState<EarnedAchievement[] | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [curriculumSubTab, setCurriculumSubTab] = useState<'modules' | 'resources'>('modules');
  const [resourceModuleFilter, setResourceModuleFilter] = useState<string>('ALL');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(NZ_CURRICULUM_MODULES[0].id);
  const [autoStartSignal, setAutoStartSignal] = useState<number>(0);

  // Modals
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalModule, setLogModalModule] = useState<CurriculumModule | undefined>(undefined);
  const [logModalMinutes, setLogModalMinutes] = useState<number | undefined>(undefined);
  const [editingLog, setEditingLog] = useState<StudyLog | null>(null);
  const [addProfileOpen, setAddProfileOpen] = useState(false);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAccount(null);
        setFamily(null);
        setProfiles([]);
        setLogs([]);
        setResources([]);
        setSessions([]);
        setAchievements([]);
        setEarnedAchievements([]);
        setAuthReady(true);
        return;
      }

      setAccountLoading(true);
      try {
        const existing = await getUserAccount(user.uid);
        setAccount(existing);
      } catch (err) {
        console.error(err);
      } finally {
        setAccountLoading(false);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to family data only after auth + onboarding complete
  useEffect(() => {
    if (!firebaseUser || !account) return;

    void ensureDefaultAchievements(account.familyId, firebaseUser.uid, [firebaseUser.uid]).catch(
      () => {}
    );

    const unsubFam = subscribeFamily(account.familyId, (fam) => setFamily(fam));
    const unsubProf = subscribeFamilyProfiles(account.familyId, firebaseUser.uid, (list) => {
      setProfiles(list);
      setActiveProfileId((prev) => {
        if (prev && list.some((p) => p.id === prev)) return prev;
        const firstStudent = list.find((p) => p.role === 'Student');
        return firstStudent?.id || list[0]?.id || '';
      });
    });
    const unsubLogs = subscribeStudyLogs(account.familyId, firebaseUser.uid, (list) => {
      setLogs(list);
    });
    const unsubResources = subscribeStudyResources(account.familyId, firebaseUser.uid, (list) => {
      setResources(list);
    });
    const unsubSessions = subscribeTutorSessions(account.familyId, firebaseUser.uid, (list) => {
      setSessions(list);
    });
    const unsubAchievements = subscribeAchievements(account.familyId, firebaseUser.uid, (list) => {
      setAchievements(list);
    });
    const unsubEarned = subscribeEarnedAchievements(
      account.familyId,
      firebaseUser.uid,
      (list) => {
        setEarnedAchievements(list);
      }
    );

    return () => {
      unsubFam();
      unsubProf();
      unsubLogs();
      unsubResources();
      unsubSessions();
      unsubAchievements();
      unsubEarned();
    };
  }, [firebaseUser?.uid, account?.familyId]);

  // Synchronize memberUids across family documents if another parent/teen joins the same familyId
  useEffect(() => {
    if (!family || !firebaseUser) return;
    if (!family.memberUids.includes(firebaseUser.uid)) return;
    void syncMemberAccessAcrossFamily(
      family.memberUids,
      profiles,
      logs,
      sessions,
      achievements,
      earnedAchievements,
      resources
    ).catch(() => {});
  }, [
    family?.memberUids.join(','),
    profiles.length,
    logs.length,
    resources.length,
    sessions.length,
    achievements.length,
    earnedAchievements.length,
    firebaseUser?.uid,
  ]);

  const activeProfile: FamilyProfile | null = useMemo(() => {
    if (profiles.length === 0) return null;
    return profiles.find((p) => p.id === activeProfileId) || profiles[0];
  }, [profiles, activeProfileId]);

  async function handleSignIn() {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
    setActiveView('overview');
  }

  function handleStartTimerFromModule(mod: CurriculumModule) {
    setSelectedModuleId(mod.id);
    setAutoStartSignal((n) => n + 1);
    setActiveView('overview');
  }

  async function handleAskMentorForModule(mod: CurriculumModule) {
    setSelectedModuleId(mod.id);
    if (firebaseUser && account && activeProfile) {
      const existing = sessions.find(
        (s) => s.studentProfileId === activeProfile.id && s.moduleId === mod.id
      );
      if (existing) {
        setActiveSessionId(existing.id);
      } else {
        const created = await createTutorSession({
          familyId: account.familyId,
          ownerUid: firebaseUser.uid,
          memberUids: family?.memberUids || [firebaseUser.uid],
          studentProfileId: activeProfile.id,
          module: mod,
        });
        setActiveSessionId(created.id);
      }
    }
    setActiveView('tutor');
  }

  function handleFinishTimer(minutes: number, mod: CurriculumModule) {
    setEditingLog(null);
    setLogModalModule(mod);
    setLogModalMinutes(minutes);
    setLogModalOpen(true);
  }

  function handleOpenManualLog() {
    const mod = NZ_CURRICULUM_MODULES.find((m) => m.id === selectedModuleId) || NZ_CURRICULUM_MODULES[0];
    setEditingLog(null);
    setLogModalModule(mod);
    setLogModalMinutes(45);
    setLogModalOpen(true);
  }

  async function handleSaveLog(payload: {
    module: CurriculumModule;
    date: string;
    durationMinutes: number;
    reflectionNotes: string;
    evidenceFiles: string[];
    status: 'In Progress' | 'Completed';
  }) {
    if (!firebaseUser || !account || !activeProfile) return;
    if (editingLog) {
      await updateStudyLog(editingLog.id, payload);
    } else {
      await createStudyLog({
        familyId: account.familyId,
        ownerUid: firebaseUser.uid,
        memberUids: family?.memberUids || [firebaseUser.uid],
        studentProfile: activeProfile,
        ...payload,
      });
    }
  }

  async function handleVerifyLog(log: StudyLog) {
    if (!account || !firebaseUser) return;
    const newlyUnlocked = await verifyStudyLogAndCheckAchievements({
      log,
      verifiedByName: account.fullName,
      ownerUid: firebaseUser.uid,
      memberUids: family?.memberUids || [firebaseUser.uid],
      allLogs: logs,
      achievements,
      alreadyEarned: earnedAchievements,
    });
    if (newlyUnlocked.length > 0) {
      setUnlockedToast(newlyUnlocked);
      window.setTimeout(() => setUnlockedToast(null), 8000);
    }
  }

  async function handleDeleteLog(logId: string) {
    await deleteStudyLog(logId);
  }

  async function handleAddProfile(payload: {
    fullName: string;
    role: 'Parent' | 'Student';
    yearLevel: 'Year 9' | 'Year 10' | 'Year 11' | 'Year 12' | 'Year 13';
    dateOfBirth: string;
    dailyGoalHours: number;
  }) {
    if (!firebaseUser || !account) return;
    const created = await addFamilyProfile({
      familyId: account.familyId,
      ownerUid: firebaseUser.uid,
      memberUids: family?.memberUids || [firebaseUser.uid],
      ...payload,
    });
    setActiveProfileId(created.id);
  }

  async function handleUpdateDailyGoal(profileId: string, hours: number) {
    if (!account) return;
    await updateProfileDailyGoal(account.familyId, profileId, hours);
  }

  async function handleCreateResource(payload: {
    module: CurriculumModule;
    title: string;
    resourceType: ResourceType;
    url: string;
    notes: string;
  }) {
    if (!firebaseUser || !account) return;
    await createStudyResource({
      familyId: account.familyId,
      ownerUid: firebaseUser.uid,
      memberUids: family?.memberUids || [firebaseUser.uid],
      addedByName: account.fullName,
      ...payload,
    });
  }

  async function handleDeleteResource(resourceId: string) {
    if (!account) return;
    await deleteStudyResource(account.familyId, resourceId);
  }

  async function handleCreateAchievement(payload: {
    title: string;
    icon: string;
    criteria: string;
    metricType: AchievementMetricType;
    threshold: number;
    subjectFilter?: NZSubject;
  }) {
    if (!firebaseUser || !account) return;
    await createCustomAchievement({
      familyId: account.familyId,
      ownerUid: firebaseUser.uid,
      memberUids: family?.memberUids || [firebaseUser.uid],
      ...payload,
    });
  }

  function handleNavigateView(view: ActiveView) {
    if (view === 'curriculum') {
      setCurriculumSubTab('modules');
      setResourceModuleFilter('ALL');
    }
    setActiveView(view);
  }

  function handleOpenResourcesForModule(moduleId: string) {
    setCurriculumSubTab('resources');
    setResourceModuleFilter(moduleId);
    setActiveView('curriculum');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F7] text-[#111C18]">
      <TopNav
        isAuthenticated={Boolean(firebaseUser)}
        hasAccount={Boolean(account)}
        activeView={activeView}
        onNavigate={handleNavigateView}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        signingIn={signingIn}
      />

      {unlockedToast && unlockedToast.length > 0 && (
        <div className="no-print max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-4">
          <div
            role="status"
            className="bg-[#0E6B4E] text-white rounded-xl px-5 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <Award className="w-5 h-5 shrink-0" />
              <div className="text-xs sm:text-sm">
                <span className="font-semibold">
                  Achievement Unlocked for {unlockedToast[0].studentName}:
                </span>{' '}
                <span>{unlockedToast.map((b) => b.title).join(', ')}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUnlockedToast(null)}
              aria-label="Dismiss notification"
              className="p-1 hover:bg-white/15 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {!authReady || accountLoading ? (
          <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-20 text-center">
            <p className="text-sm text-[#4A5A53]">Loading your Aotearoa study workspace...</p>
          </main>
        ) : !firebaseUser ? (
          <LandingAuth onSignIn={handleSignIn} signingIn={signingIn} authError={authError} />
        ) : !account ? (
          <WhanauOnboarding
            uid={firebaseUser.uid}
            email={firebaseUser.email || ''}
            displayName={firebaseUser.displayName || ''}
            onComplete={({ account: newAccount, family: newFamily, profile: newProfile }) => {
              setAccount(newAccount);
              setFamily(newFamily);
              setProfiles([newProfile]);
              setActiveProfileId(newProfile.id);
            }}
          />
        ) : !activeProfile ? (
          <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
            <p className="text-sm text-[#4A5A53]">Setting up learner profile...</p>
          </main>
        ) : (
          <>
            {activeView === 'overview' && (
              <OverviewDashboard
                account={account}
                family={family}
                profiles={profiles}
                activeProfile={activeProfile}
                onSelectProfile={setActiveProfileId}
                onOpenAddProfile={() => setAddProfileOpen(true)}
                logs={logs}
                resources={resources}
                achievements={achievements}
                earnedAchievements={earnedAchievements}
                selectedModuleId={selectedModuleId}
                onSelectModule={setSelectedModuleId}
                onFinishTimer={handleFinishTimer}
                onOpenManualLog={handleOpenManualLog}
                onVerifyLog={handleVerifyLog}
                onUpdateDailyGoal={handleUpdateDailyGoal}
                onAskMentor={handleAskMentorForModule}
                onNavigate={handleNavigateView}
                onOpenResourcesForModule={handleOpenResourcesForModule}
                autoStartSignal={autoStartSignal}
              />
            )}

            {activeView === 'parent' && (
              <ParentDashboard
                familyName={family?.familyName || 'Whānau'}
                isParentAccount={account.role === 'Parent'}
                profiles={profiles}
                logs={logs}
                resources={resources}
                sessions={sessions}
                achievements={achievements}
                earnedAchievements={earnedAchievements}
                onVerifyLog={handleVerifyLog}
                onUpdateDailyGoal={handleUpdateDailyGoal}
                onCreateResource={handleCreateResource}
                onDeleteResource={handleDeleteResource}
                onOpenSession={(sessionId) => {
                  setActiveSessionId(sessionId);
                  setActiveView('tutor');
                }}
                onNavigate={handleNavigateView}
                onCreateAchievement={handleCreateAchievement}
              />
            )}

            {activeView === 'curriculum' && (
              <CurriculumExplorer
                logs={logs}
                resources={resources}
                canManageResources={account.role === 'Parent'}
                activeStudentId={activeProfile.id}
                initialSubTab={curriculumSubTab}
                initialResourceModuleId={resourceModuleFilter}
                onStartTimerForModule={handleStartTimerFromModule}
                onAskMentorForModule={handleAskMentorForModule}
                onCreateResource={handleCreateResource}
                onDeleteResource={handleDeleteResource}
              />
            )}

            {activeView === 'tutor' && (
              <SocraticTutor
                uid={firebaseUser.uid}
                familyId={account.familyId}
                memberUids={family?.memberUids || [firebaseUser.uid]}
                activeProfile={activeProfile}
                sessions={sessions}
                activeSessionId={activeSessionId}
                onSelectSession={setActiveSessionId}
                defaultModuleId={selectedModuleId}
              />
            )}

            {activeView === 'logs' && (
              <StudyLogsView
                logs={logs}
                activeProfile={activeProfile}
                isParentAccount={account.role === 'Parent'}
                onOpenManualLog={handleOpenManualLog}
                onEditLog={(log) => {
                  setEditingLog(log);
                  setLogModalOpen(true);
                }}
                onVerifyLog={handleVerifyLog}
                onDeleteLog={handleDeleteLog}
              />
            )}

            {activeView === 'report' && (
              <MoeReportView
                familyId={account.familyId}
                familyName={family?.familyName || 'Whānau'}
                activeProfile={activeProfile}
                logs={logs}
              />
            )}
          </>
        )}
      </div>

      <footer className="no-print border-t border-[#E2E8E5] bg-white py-5 mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5B6B64]">
          <span>Kōwhai Ako · Aotearoa New Zealand Home Education (Ages 13+)</span>
          <span>Aligned with Te Mātaiaho Phase 4 &amp; NCEA Foundational Pathways</span>
        </div>
      </footer>

      {logModalOpen && activeProfile && (
        <LogModal
          initialModule={logModalModule}
          initialDurationMinutes={logModalMinutes}
          existingLog={editingLog}
          studentName={activeProfile.fullName}
          onClose={() => {
            setLogModalOpen(false);
            setEditingLog(null);
          }}
          onSave={handleSaveLog}
        />
      )}

      {addProfileOpen && (
        <AddProfileModal onClose={() => setAddProfileOpen(false)} onAdd={handleAddProfile} />
      )}
    </div>
  );
}
