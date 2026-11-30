import type { AchievementMetricType, NZSubject, StudyLog } from '../types/homeschool';

export interface DefaultAchievementSeed {
  id: string;
  title: string;
  icon: string;
  criteria: string;
  metricType: AchievementMetricType;
  threshold: number;
  subjectFilter?: NZSubject;
}

export const DEFAULT_ACHIEVEMENTS: DefaultAchievementSeed[] = [
  {
    id: 'ach_first_verified',
    title: 'First Verified Mahi',
    icon: 'Award',
    criteria: 'Complete 1 Parent Verified study log',
    metricType: 'verified_logs_count',
    threshold: 1,
  },
  {
    id: 'ach_five_hours',
    title: 'Five-Hour Focus',
    icon: 'Flame',
    criteria: 'Reach 5 hours of Parent Verified study',
    metricType: 'verified_hours_total',
    threshold: 5,
  },
  {
    id: 'ach_fifteen_hours',
    title: 'Kōwhai Persistence',
    icon: 'Trophy',
    criteria: 'Reach 15 hours of Parent Verified study',
    metricType: 'verified_hours_total',
    threshold: 15,
  },
  {
    id: 'ach_balanced_akonga',
    title: 'Balanced Ākonga',
    icon: 'Compass',
    criteria: 'Earn Parent Verified study logs in at least 3 NZ subjects',
    metricType: 'distinct_subjects_verified',
    threshold: 3,
  },
  {
    id: 'ach_te_reo_explorer',
    title: 'Te Reo Kōrero Explorer',
    icon: 'BookOpen',
    criteria: 'Log 2 Parent Verified hours in Te Reo Māori',
    metricType: 'subject_verified_hours',
    threshold: 2,
    subjectFilter: 'Te Reo Māori',
  },
  {
    id: 'ach_kaitiaki_scholar',
    title: 'Kaitiaki Scholar',
    icon: 'Leaf',
    criteria: 'Log 3 Parent Verified hours in Science',
    metricType: 'subject_verified_hours',
    threshold: 3,
    subjectFilter: 'Science',
  },
  {
    id: 'ach_matariki_navigator',
    title: 'Matariki Navigator',
    icon: 'Star',
    criteria: 'Log 3 Parent Verified hours in Maths',
    metricType: 'subject_verified_hours',
    threshold: 3,
    subjectFilter: 'Maths',
  },
];

export const ACHIEVEMENT_ICON_NAMES = [
  'Award',
  'Flame',
  'Trophy',
  'Compass',
  'BookOpen',
  'Leaf',
  'Star',
] as const;

export function evaluateAchievementCriteria(
  achievement: {
    metricType: AchievementMetricType;
    threshold: number;
    subjectFilter?: NZSubject;
  },
  verifiedLogsForStudent: StudyLog[]
): boolean {
  const count = verifiedLogsForStudent.length;
  const totalHours =
    verifiedLogsForStudent.reduce((sum, l) => sum + l.durationMinutes, 0) / 60;
  const distinctSubjects = new Set(verifiedLogsForStudent.map((l) => l.subject)).size;

  switch (achievement.metricType) {
    case 'verified_logs_count':
      return count >= achievement.threshold;
    case 'verified_hours_total':
      return totalHours >= achievement.threshold;
    case 'distinct_subjects_verified':
      return distinctSubjects >= achievement.threshold;
    case 'subject_verified_hours': {
      if (!achievement.subjectFilter) return false;
      const subjectHours =
        verifiedLogsForStudent
          .filter((l) => l.subject === achievement.subjectFilter)
          .reduce((sum, l) => sum + l.durationMinutes, 0) / 60;
      return subjectHours >= achievement.threshold;
    }
    default:
      return false;
  }
}
