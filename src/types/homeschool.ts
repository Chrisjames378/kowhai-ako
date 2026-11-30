export type UserRole = 'Parent' | 'Student';

export type YearLevel = 'Year 9' | 'Year 10' | 'Year 11' | 'Year 12' | 'Year 13';

export type NZSubject =
  | 'Maths'
  | 'English'
  | 'Science'
  | 'Social Sciences'
  | 'Te Reo Māori'
  | 'Digital & Trades';

export type LogStatus = 'In Progress' | 'Completed' | 'Parent Verified';

export type ChatRole = 'user' | 'model';

export const USER_ROLES: UserRole[] = ['Parent', 'Student'];

export const YEAR_LEVELS: YearLevel[] = ['Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'];

export const NZ_SUBJECTS: NZSubject[] = [
  'Maths',
  'English',
  'Science',
  'Social Sciences',
  'Te Reo Māori',
  'Digital & Trades',
];

export const LOG_STATUSES: LogStatus[] = ['In Progress', 'Completed', 'Parent Verified'];

export interface UserAccount {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  familyId: string;
  yearLevel: YearLevel;
  dateOfBirth?: string;
  studyStreak: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Family {
  familyId: string;
  familyName: string;
  createdByUid: string;
  memberUids: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FamilyProfile {
  id: string;
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  fullName: string;
  role: UserRole;
  yearLevel: YearLevel;
  dateOfBirth?: string;
  studyStreak: number;
  dailyGoalHours?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ResourceType = 'Web Link' | 'PDF Notes' | 'Video Tutorial';

export const RESOURCE_TYPES: ResourceType[] = ['Web Link', 'PDF Notes', 'Video Tutorial'];

export interface StudyResource {
  id: string;
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  moduleId: string;
  moduleTitle: string;
  subject: NZSubject;
  title: string;
  resourceType: ResourceType;
  url: string;
  notes: string;
  addedByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CurriculumModule {
  id: string;
  title: string;
  subject: NZSubject;
  nzAlignment: string;
  description: string;
  estimatedHours: number;
  prerequisites: string[];
  starterPrompts: string[];
}

export interface StudyLog {
  id: string;
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  studentProfileId: string;
  studentName: string;
  moduleId: string;
  moduleTitle: string;
  subject: NZSubject;
  date: string;
  durationMinutes: number;
  reflectionNotes: string;
  evidenceFiles: string[];
  status: LogStatus;
  verifiedByName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorSession {
  id: string;
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  studentProfileId: string;
  moduleId: string;
  moduleTitle: string;
  subject: NZSubject;
  title: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AIMessage {
  id: string;
  sessionId: string;
  ownerUid: string;
  memberUids: string[];
  senderRole: ChatRole;
  content: string;
  createdAt?: unknown;
}

export type AchievementMetricType =
  | 'verified_logs_count'
  | 'verified_hours_total'
  | 'subject_verified_hours'
  | 'distinct_subjects_verified';

export interface Achievement {
  id: string;
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  title: string;
  icon: string;
  criteria: string;
  metricType: AchievementMetricType;
  threshold: number;
  subjectFilter?: NZSubject;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EarnedAchievement {
  id: string;
  familyId: string;
  ownerUid: string;
  memberUids: string[];
  studentProfileId: string;
  studentName: string;
  achievementId: string;
  title: string;
  icon: string;
  criteria: string;
  unlockedByLogId: string;
  earnedDate: string;
  createdAt?: unknown;
}

export type ActiveView = 'overview' | 'parent' | 'curriculum' | 'tutor' | 'logs' | 'report';
