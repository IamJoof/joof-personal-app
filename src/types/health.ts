import type { LoggedFoodItem, NutritionTotals } from './food';

export type Sex = 'male' | 'female';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

export type GoalType = 'lose' | 'maintain' | 'gain';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface UserProfile {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goalType: GoalType;
  customTargetCalories?: number;
  waterTargetMl: number;
}

export interface DailyMeals {
  breakfast: LoggedFoodItem[];
  lunch: LoggedFoodItem[];
  dinner: LoggedFoodItem[];
  snacks: LoggedFoodItem[];
}

export interface DailyLog {
  dateKey: string;
  waterMl: number;
  weightKg?: number;
  exerciseCalories: number;
  meals: DailyMeals;
}

export interface CalorieBudget {
  targetCalories: number;
  deficitOrSurplus: number;
}

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface BmiResult {
  value: number;
  category: BmiCategory;
  healthyMinKg: number;
  healthyMaxKg: number;
}

export interface DailySummary {
  bmr: number;
  tdee: number;
  bmi: BmiResult;
  budget: CalorieBudget;
  consumed: NutritionTotals;
  remainingCalories: number;
  bonusDeficitCalories: number;
  waterProgressPct: number;
}
