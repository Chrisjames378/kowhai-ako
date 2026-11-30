import { Award, BookOpen, Compass, Flame, Leaf, Star, Trophy } from 'lucide-react';

interface AchievementIconProps {
  name: string;
  className?: string;
}

export function AchievementIcon({ name, className = 'w-4 h-4' }: AchievementIconProps) {
  switch (name) {
    case 'Flame':
      return <Flame className={className} />;
    case 'Trophy':
      return <Trophy className={className} />;
    case 'Compass':
      return <Compass className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'Leaf':
      return <Leaf className={className} />;
    case 'Star':
      return <Star className={className} />;
    case 'Award':
    default:
      return <Award className={className} />;
  }
}
