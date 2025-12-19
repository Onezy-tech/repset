export interface MemberStats {
  memberSince: string;
  totalWorkouts: number;
  classesAttended: number;
  currentStreak: number;
  favoriteClass: string;
}

export interface Achievement {
  id: string;
  type: 'STREAK' | 'GOAL' | 'MILESTONE';
  title: string;
  description: string;
  completedAt: string;
  icon: 'trophy' | 'medal' | 'star';
}

export interface MemberAchievements {
  recent: Achievement[];
  total: number;
}
