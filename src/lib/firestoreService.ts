import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_ACHIEVEMENTS, evaluateAchievementCriteria } from '../data/achievements';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  Achievement,
  AchievementMetricType,
  AIMessage,
  ChatRole,
  CurriculumModule,
  EarnedAchievement,
  Family,
  FamilyProfile,
  LogStatus,
  NZSubject,
  ResourceType,
  StudyLog,
  StudyResource,
  TutorSession,
  UserAccount,
  UserRole,
  YearLevel,
} from '../types/homeschool';

export function clampDailyGoalHours(value?: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 3;
  const clamped = Math.max(0.5, Math.min(12, value));
  return Math.round(clamped * 2) / 2;
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed.length < 10 || trimmed.length > 600) return false;
  return /^https?:\/\/.+/.test(trimmed);
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function normalizeFamilyCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
}

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface OnboardingInput {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  yearLevel: YearLevel;
  dateOfBirth: string;
  mode: 'create' | 'join';
  familyId: string;
  familyName: string;
}

export async function completeWhanauOnboarding(input: OnboardingInput): Promise<{
  account: UserAccount;
  family: Family;
  profile: FamilyProfile;
}> {
  const cleanFamilyId = normalizeFamilyCode(input.familyId);
  if (cleanFamilyId.length < 3) {
    throw new Error('Whānau code must be at least 3 characters (letters, numbers, or hyphens).');
  }

  const cleanName = input.fullName.trim().slice(0, 100);
  if (!cleanName) {
    throw new Error('Please enter your full name.');
  }

  const cleanDob = input.dateOfBirth.trim().slice(0, 20);
  const famRef = doc(db, 'families', cleanFamilyId);
  let memberUids: string[] = [input.uid];
  let familyName = input.familyName.trim().slice(0, 100) || `${cleanName.split(' ')[0]}'s Whānau`;

  try {
    const existingFamSnap = await getDoc(famRef);
    if (input.mode === 'create') {
      if (existingFamSnap.exists()) {
        throw new Error(`Whānau code "${cleanFamilyId}" is already in use. Choose another code or select Join Whānau.`);
      }
      await setDoc(famRef, {
        familyId: cleanFamilyId,
        familyName,
        createdByUid: input.uid,
        memberUids: [input.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      if (!existingFamSnap.exists()) {
        throw new Error(`No Whānau found with code "${cleanFamilyId}". Check the code with your parent or create a new Whānau.`);
      }
      const existingData = existingFamSnap.data() as Family;
      familyName = existingData.familyName;
      const merged = Array.from(new Set([...(existingData.memberUids || []), input.uid])).slice(0, 10);
      memberUids = merged;
      if (!existingData.memberUids?.includes(input.uid)) {
        await updateDoc(famRef, {
          memberUids: merged,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Whānau') || error.message.includes('code'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `families/${cleanFamilyId}`);
  }

  const accountPayload: Record<string, unknown> = {
    uid: input.uid,
    fullName: cleanName,
    email: input.email.trim().slice(0, 150),
    role: input.role,
    familyId: cleanFamilyId,
    yearLevel: input.yearLevel,
    studyStreak: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanDob) {
    accountPayload.dateOfBirth = cleanDob;
  }

  try {
    await setDoc(doc(db, 'users', input.uid), accountPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${input.uid}`);
  }

  const profileId = makeSafeId('prof');
  const defaultGoal = 3;
  const profilePayload: Record<string, unknown> = {
    id: profileId,
    familyId: cleanFamilyId,
    ownerUid: input.uid,
    memberUids,
    fullName: cleanName,
    role: input.role,
    yearLevel: input.yearLevel,
    studyStreak: 0,
    dailyGoalHours: defaultGoal,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanDob) {
    profilePayload.dateOfBirth = cleanDob;
  }

  try {
    await setDoc(doc(db, 'families', cleanFamilyId, 'profiles', profileId), profilePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `families/${cleanFamilyId}/profiles/${profileId}`);
  }

  return {
    account: {
      uid: input.uid,
      fullName: cleanName,
      email: input.email,
      role: input.role,
      familyId: cleanFamilyId,
      yearLevel: input.yearLevel,
      dateOfBirth: cleanDob || undefined,
      studyStreak: 0,
    },
    family: {
      familyId: cleanFamilyId,
      familyName,
      createdByUid: input.uid,
      memberUids,
    },
    profile: {
      id: profileId,
      familyId: cleanFamilyId,
      ownerUid: input.uid,
      memberUids,
      fullName: cleanName,
      role: input.role,
      yearLevel: input.yearLevel,
      dateOfBirth: cleanDob || undefined,
      studyStreak: 0,
      dailyGoalHours: defaultGoal,
    },
  };
}

export function subscribeFamily(
  familyId: string,
  onData: (family: Family | null) => void
): Unsubscribe {
  const path = `families/${familyId}`;
  return onSnapshot(
    doc(db, 'families', familyId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as Family) : null);
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribeFamilyProfiles(
  familyId: string,
  uid: string,
  onData: (profiles: FamilyProfile[]) => void
): Unsubscribe {
  const path = `families/${familyId}/profiles`;
  const q = query(
    collection(db, 'families', familyId, 'profiles'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as FamilyProfile);
      items.sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeStudyLogs(
  familyId: string,
  uid: string,
  onData: (logs: StudyLog[]) => void
): Unsubscribe {
  const path = 'studyLogs';
  const q = query(
    collection(db, 'studyLogs'),
    where('memberUids', 'array-contains', uid),
    where('familyId', '==', familyId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as StudyLog);
      items.sort((a, b) => b.date.localeCompare(a.date));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeTutorSessions(
  familyId: string,
  uid: string,
  onData: (sessions: TutorSession[]) => void
): Unsubscribe {
  const path = 'tutorSessions';
  const q = query(
    collection(db, 'tutorSessions'),
    where('memberUids', 'array-contains', uid),
    where('familyId', '==', familyId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as TutorSession);
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeSessionMessages(
  sessionId: string,
  uid: string,
  onData: (messages: AIMessage[]) => void
): Unsubscribe {
  const path = `tutorSessions/${sessionId}/messages`;
  const q = query(
    collection(db, 'tutorSessions', sessionId, 'messages'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as AIMessage);
      items.sort((a, b) => {
        const at = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        const bt = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        return at - bt;
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function addFamilyProfile(params: {
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  fullName: string;
  role: UserRole;
  yearLevel: YearLevel;
  dateOfBirth?: string;
  dailyGoalHours?: number;
}): Promise<FamilyProfile> {
  const profileId = makeSafeId('prof');
  const cleanName = params.fullName.trim().slice(0, 100);
  const cleanDob = (params.dateOfBirth || '').trim().slice(0, 20);
  const safeMembers = Array.from(new Set([...params.memberUids, params.ownerUid])).slice(0, 10);
  const safeGoal = clampDailyGoalHours(params.dailyGoalHours);

  const payload: Record<string, unknown> = {
    id: profileId,
    familyId: params.familyId,
    ownerUid: params.ownerUid,
    memberUids: safeMembers,
    fullName: cleanName,
    role: params.role,
    yearLevel: params.yearLevel,
    studyStreak: 0,
    dailyGoalHours: safeGoal,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanDob) {
    payload.dateOfBirth = cleanDob;
  }

  const path = `families/${params.familyId}/profiles/${profileId}`;
  try {
    await setDoc(doc(db, 'families', params.familyId, 'profiles', profileId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: profileId,
    familyId: params.familyId,
    ownerUid: params.ownerUid,
    memberUids: safeMembers,
    fullName: cleanName,
    role: params.role,
    yearLevel: params.yearLevel,
    dateOfBirth: cleanDob || undefined,
    studyStreak: 0,
    dailyGoalHours: safeGoal,
  };
}

export async function updateProfileDailyGoal(
  familyId: string,
  profileId: string,
  dailyGoalHours: number
): Promise<void> {
  const safeGoal = clampDailyGoalHours(dailyGoalHours);
  const path = `families/${familyId}/profiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'families', familyId, 'profiles', profileId), {
      dailyGoalHours: safeGoal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createStudyLog(params: {
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  studentProfile: FamilyProfile;
  module: CurriculumModule;
  date: string;
  durationMinutes: number;
  reflectionNotes: string;
  evidenceFiles: string[];
  status: 'In Progress' | 'Completed';
}): Promise<string> {
  const logId = makeSafeId('log');
  const safeMembers = Array.from(new Set([...params.memberUids, params.ownerUid])).slice(0, 10);
  const safeDuration = Math.max(1, Math.min(1440, Math.round(params.durationMinutes)));
  const safeNotes = params.reflectionNotes.trim().slice(0, 3000);
  const safeEvidence = params.evidenceFiles
    .map((f) => f.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, 10);

  const path = `studyLogs/${logId}`;
  try {
    await setDoc(doc(db, 'studyLogs', logId), {
      id: logId,
      familyId: params.familyId,
      ownerUid: params.ownerUid,
      memberUids: safeMembers,
      studentProfileId: params.studentProfile.id,
      studentName: params.studentProfile.fullName.slice(0, 100),
      moduleId: params.module.id,
      moduleTitle: params.module.title.slice(0, 200),
      subject: params.module.subject,
      date: params.date.slice(0, 30),
      durationMinutes: safeDuration,
      reflectionNotes: safeNotes,
      evidenceFiles: safeEvidence,
      status: params.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Update learner study streak
    const nextStreak = (params.studentProfile.studyStreak || 0) + 1;
    await updateDoc(
      doc(db, 'families', params.familyId, 'profiles', params.studentProfile.id),
      {
        studyStreak: nextStreak,
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return logId;
}

export async function updateStudyLog(
  logId: string,
  updates: {
    durationMinutes: number;
    reflectionNotes: string;
    evidenceFiles: string[];
    status: 'In Progress' | 'Completed';
    date: string;
    module: CurriculumModule;
  }
): Promise<void> {
  const path = `studyLogs/${logId}`;
  const safeDuration = Math.max(1, Math.min(1440, Math.round(updates.durationMinutes)));
  const safeNotes = updates.reflectionNotes.trim().slice(0, 3000);
  const safeEvidence = updates.evidenceFiles
    .map((f) => f.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, 10);

  try {
    await updateDoc(doc(db, 'studyLogs', logId), {
      durationMinutes: safeDuration,
      reflectionNotes: safeNotes,
      evidenceFiles: safeEvidence,
      status: updates.status,
      date: updates.date.slice(0, 30),
      moduleId: updates.module.id,
      moduleTitle: updates.module.title.slice(0, 200),
      subject: updates.module.subject,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function verifyStudyLogAndCheckAchievements(params: {
  log: StudyLog;
  verifiedByName: string;
  ownerUid: string;
  memberUids: string[];
  allLogs: StudyLog[];
  achievements: Achievement[];
  alreadyEarned: EarnedAchievement[];
}): Promise<EarnedAchievement[]> {
  const { log, verifiedByName, ownerUid, memberUids, allLogs, achievements, alreadyEarned } = params;
  const path = `studyLogs/${log.id}`;
  const safeVerifier = verifiedByName.trim().slice(0, 100) || 'Whānau Parent';

  try {
    await updateDoc(doc(db, 'studyLogs', log.id), {
      status: 'Parent Verified' as LogStatus,
      verifiedByName: safeVerifier,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  // Build updated list of Parent Verified logs for this student
  const verifiedLogsForStudent = allLogs
    .map((l) => (l.id === log.id ? { ...l, status: 'Parent Verified' as LogStatus } : l))
    .filter((l) => l.studentProfileId === log.studentProfileId && l.status === 'Parent Verified');

  const activeAchievements =
    achievements.length > 0
      ? achievements
      : DEFAULT_ACHIEVEMENTS.map((seed) => ({
          ...seed,
          familyId: log.familyId,
          ownerUid,
          memberUids,
        }));

  const earnedSet = new Set(
    alreadyEarned
      .filter((e) => e.studentProfileId === log.studentProfileId)
      .map((e) => e.achievementId)
  );

  const safeMembers = Array.from(new Set([...memberUids, ownerUid])).slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  const newlyUnlocked: EarnedAchievement[] = [];

  for (const ach of activeAchievements) {
    if (earnedSet.has(ach.id)) continue;
    if (!evaluateAchievementCriteria(ach, verifiedLogsForStudent)) continue;

    const earnedId = `${log.studentProfileId}_${ach.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    const earnedPath = `families/${log.familyId}/earnedAchievements/${earnedId}`;
    const record: EarnedAchievement = {
      id: earnedId,
      familyId: log.familyId,
      ownerUid,
      memberUids: safeMembers,
      studentProfileId: log.studentProfileId,
      studentName: log.studentName.slice(0, 100),
      achievementId: ach.id,
      title: ach.title.slice(0, 100),
      icon: ach.icon.slice(0, 40),
      criteria: ach.criteria.slice(0, 300),
      unlockedByLogId: log.id,
      earnedDate: today,
    };

    try {
      await setDoc(doc(db, 'families', log.familyId, 'earnedAchievements', earnedId), {
        ...record,
        createdAt: serverTimestamp(),
      });
      newlyUnlocked.push(record);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, earnedPath);
    }
  }

  return newlyUnlocked;
}

export async function ensureDefaultAchievements(
  familyId: string,
  ownerUid: string,
  memberUids: string[]
): Promise<void> {
  const path = `families/${familyId}/achievements`;
  try {
    const q = query(
      collection(db, 'families', familyId, 'achievements'),
      where('memberUids', 'array-contains', ownerUid)
    );
    const snap = await getDocs(q);
    if (!snap.empty) return;

    const safeMembers = Array.from(new Set([...memberUids, ownerUid])).slice(0, 10);
    for (const seed of DEFAULT_ACHIEVEMENTS) {
      const payload: Record<string, unknown> = {
        id: seed.id,
        familyId,
        ownerUid,
        memberUids: safeMembers,
        title: seed.title,
        icon: seed.icon,
        criteria: seed.criteria,
        metricType: seed.metricType,
        threshold: seed.threshold,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (seed.subjectFilter) {
        payload.subjectFilter = seed.subjectFilter;
      }
      await setDoc(doc(db, 'families', familyId, 'achievements', seed.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCustomAchievement(params: {
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  title: string;
  icon: string;
  criteria: string;
  metricType: AchievementMetricType;
  threshold: number;
  subjectFilter?: NZSubject;
}): Promise<void> {
  const achId = makeSafeId('ach');
  const safeMembers = Array.from(new Set([...params.memberUids, params.ownerUid])).slice(0, 10);
  const path = `families/${params.familyId}/achievements/${achId}`;
  const payload: Record<string, unknown> = {
    id: achId,
    familyId: params.familyId,
    ownerUid: params.ownerUid,
    memberUids: safeMembers,
    title: params.title.trim().slice(0, 100),
    icon: params.icon.trim().slice(0, 40) || 'Award',
    criteria: params.criteria.trim().slice(0, 300),
    metricType: params.metricType,
    threshold: Math.max(1, Math.min(10000, Math.round(params.threshold))),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.metricType === 'subject_verified_hours' && params.subjectFilter) {
    payload.subjectFilter = params.subjectFilter;
  }

  try {
    await setDoc(doc(db, 'families', params.familyId, 'achievements', achId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAchievements(
  familyId: string,
  uid: string,
  onData: (achievements: Achievement[]) => void
): Unsubscribe {
  const path = `families/${familyId}/achievements`;
  const q = query(
    collection(db, 'families', familyId, 'achievements'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as Achievement);
      items.sort((a, b) => a.threshold - b.threshold || a.title.localeCompare(b.title));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeEarnedAchievements(
  familyId: string,
  uid: string,
  onData: (earned: EarnedAchievement[]) => void
): Unsubscribe {
  const path = `families/${familyId}/earnedAchievements`;
  const q = query(
    collection(db, 'families', familyId, 'earnedAchievements'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as EarnedAchievement);
      items.sort((a, b) => b.earnedDate.localeCompare(a.earnedDate));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function deleteStudyLog(logId: string): Promise<void> {
  const path = `studyLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'studyLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTutorSession(params: {
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  studentProfileId: string;
  module: CurriculumModule;
  title?: string;
}): Promise<TutorSession> {
  const sessionId = makeSafeId('sess');
  const safeMembers = Array.from(new Set([...params.memberUids, params.ownerUid])).slice(0, 10);
  const title = (params.title || `${params.module.subject}: ${params.module.title}`).slice(0, 160);
  const path = `tutorSessions/${sessionId}`;

  try {
    await setDoc(doc(db, 'tutorSessions', sessionId), {
      id: sessionId,
      familyId: params.familyId,
      ownerUid: params.ownerUid,
      memberUids: safeMembers,
      studentProfileId: params.studentProfileId,
      moduleId: params.module.id,
      moduleTitle: params.module.title.slice(0, 200),
      subject: params.module.subject,
      title,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: sessionId,
    familyId: params.familyId,
    ownerUid: params.ownerUid,
    memberUids: safeMembers,
    studentProfileId: params.studentProfileId,
    moduleId: params.module.id,
    moduleTitle: params.module.title,
    subject: params.module.subject,
    title,
  };
}

export async function addTutorMessage(params: {
  sessionId: string;
  ownerUid: string;
  memberUids: string[];
  senderRole: ChatRole;
  content: string;
}): Promise<void> {
  const msgId = makeSafeId('msg');
  const safeMembers = Array.from(new Set([...params.memberUids, params.ownerUid])).slice(0, 10);
  const safeContent = params.content.trim().slice(0, 10000);
  if (!safeContent) return;

  const path = `tutorSessions/${params.sessionId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'tutorSessions', params.sessionId, 'messages', msgId), {
      id: msgId,
      sessionId: params.sessionId,
      ownerUid: params.ownerUid,
      memberUids: safeMembers,
      senderRole: params.senderRole,
      content: safeContent,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'tutorSessions', params.sessionId), {
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeStudyResources(
  familyId: string,
  uid: string,
  onData: (resources: StudyResource[]) => void
): Unsubscribe {
  const path = `families/${familyId}/resources`;
  const q = query(
    collection(db, 'families', familyId, 'resources'),
    where('memberUids', 'array-contains', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as StudyResource);
      items.sort((a, b) => {
        const at = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        const bt = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
        return bt - at || a.title.localeCompare(b.title);
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createStudyResource(params: {
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  module: CurriculumModule;
  title: string;
  resourceType: ResourceType;
  url: string;
  notes: string;
  addedByName: string;
}): Promise<void> {
  const cleanTitle = params.title.trim().slice(0, 140);
  if (!cleanTitle) {
    throw new Error('Please enter a resource title.');
  }
  const cleanUrl = params.url.trim().slice(0, 600);
  if (!isValidHttpUrl(cleanUrl)) {
    throw new Error('Please enter a valid http:// or https:// URL (at least 10 characters).');
  }
  const cleanNotes = params.notes.trim().slice(0, 600);
  const cleanAuthor = params.addedByName.trim().slice(0, 100) || 'Whānau Parent';
  const safeMembers = Array.from(new Set([...params.memberUids, params.ownerUid])).slice(0, 10);
  const resourceId = makeSafeId('res');
  const path = `families/${params.familyId}/resources/${resourceId}`;

  try {
    await setDoc(doc(db, 'families', params.familyId, 'resources', resourceId), {
      id: resourceId,
      familyId: params.familyId,
      ownerUid: params.ownerUid,
      memberUids: safeMembers,
      moduleId: params.module.id,
      moduleTitle: params.module.title.slice(0, 200),
      subject: params.module.subject,
      title: cleanTitle,
      resourceType: params.resourceType,
      url: cleanUrl,
      notes: cleanNotes,
      addedByName: cleanAuthor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStudyResource(familyId: string, resourceId: string): Promise<void> {
  const path = `families/${familyId}/resources/${resourceId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'resources', resourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncMemberAccessAcrossFamily(
  familyMemberUids: string[],
  profiles: FamilyProfile[],
  logs: StudyLog[],
  sessions: TutorSession[],
  achievements: Achievement[],
  earnedAchievements: EarnedAchievement[],
  resources: StudyResource[] = []
): Promise<void> {
  const target = Array.from(new Set(familyMemberUids)).slice(0, 10);
  const needsSync = (list: string[]) => target.some((uid) => !list.includes(uid));

  for (const p of profiles) {
    if (needsSync(p.memberUids)) {
      await updateDoc(doc(db, 'families', p.familyId, 'profiles', p.id), {
        memberUids: target,
        updatedAt: serverTimestamp(),
      });
    }
  }
  for (const l of logs) {
    if (needsSync(l.memberUids)) {
      await updateDoc(doc(db, 'studyLogs', l.id), {
        memberUids: target,
        updatedAt: serverTimestamp(),
      });
    }
  }
  for (const s of sessions) {
    if (needsSync(s.memberUids)) {
      await updateDoc(doc(db, 'tutorSessions', s.id), {
        memberUids: target,
        updatedAt: serverTimestamp(),
      });
    }
  }
  for (const a of achievements) {
    if (needsSync(a.memberUids)) {
      await updateDoc(doc(db, 'families', a.familyId, 'achievements', a.id), {
        memberUids: target,
        updatedAt: serverTimestamp(),
      });
    }
  }
  for (const e of earnedAchievements) {
    if (needsSync(e.memberUids)) {
      await updateDoc(doc(db, 'families', e.familyId, 'earnedAchievements', e.id), {
        memberUids: target,
      });
    }
  }
  for (const r of resources) {
    if (needsSync(r.memberUids)) {
      await updateDoc(doc(db, 'families', r.familyId, 'resources', r.id), {
        memberUids: target,
        updatedAt: serverTimestamp(),
      });
    }
  }
}
