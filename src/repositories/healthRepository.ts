import type { FoodItem } from '../types/food';
import type { DailyLog, UserProfile } from '../types/health';

export type SaveResult =
  | { ok: true }
  | { ok: false; error: 'quota_exceeded' | 'storage_error' };

export interface HealthRepository {
  getProfile(): UserProfile;
  saveProfile(profile: UserProfile): SaveResult;
  getDailyLog(dateKey: string): DailyLog;
  saveDailyLog(dateKey: string, log: DailyLog): SaveResult;
  getRecentLogs(endDateKey: string, days: number): DailyLog[];
  getCustomFoods(): FoodItem[];
  saveCustomFood(food: FoodItem): SaveResult;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Joof',
  age: 28,
  sex: 'male',
  heightCm: 170,
  weightKg: 70,
  activityLevel: 'moderate',
  goalType: 'lose',
  waterTargetMl: 2500,
};

export function createEmptyDailyLog(dateKey: string): DailyLog {
  return {
    dateKey,
    waterMl: 0,
    exerciseCalories: 0,
    meals: {
      breakfast: [],
      lunch: [],
      dinner: [],
      snacks: [],
    },
  };
}
