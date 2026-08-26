export type User = {
  id: string;
  email: string;
  timezone: string;
};

export type Habit = {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  completedToday: boolean;
  currentStreak: number;
  longestStreak: number;
};

export type CheckIn = {
  id: string;
  habitId: string;
  completedAt: string;
  localDate: string;
  createdAt: string;
};

export type HabitDetail = Habit & { checkIns: CheckIn[] };
