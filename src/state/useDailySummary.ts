import { useMemo } from 'react';
import {
  calculateBMI,
  calculateBMR,
  calculateCalorieBudget,
  calculateRemainingCalories,
  calculateTDEE,
} from '../domain/calculator';
import { clampNonNegative, sumDailyNutrition } from '../domain/nutrition';
import type { DailySummary } from '../types/health';
import { useHealth } from './HealthContext';

export function useDailySummary(): DailySummary {
  const { profile, dailyLog } = useHealth();

  return useMemo<DailySummary>(() => {
    const effectiveWeightKg = dailyLog.weightKg ?? profile.weightKg;
    const bmr = calculateBMR(effectiveWeightKg, profile.heightCm, profile.age, profile.sex);
    const tdee = calculateTDEE(bmr, profile.activityLevel);
    const bmi = calculateBMI(effectiveWeightKg, profile.heightCm);
    const budget = calculateCalorieBudget(tdee, profile.goalType, profile.customTargetCalories);
    const consumed = sumDailyNutrition(dailyLog.meals);
    const remainingCalories = calculateRemainingCalories(
      budget.targetCalories,
      consumed.calories,
    );
    const bonusDeficitCalories = clampNonNegative(dailyLog.exerciseCalories);
    const waterProgressPct =
      profile.waterTargetMl > 0
        ? Math.min(100, Math.round((dailyLog.waterMl / profile.waterTargetMl) * 100))
        : 0;

    return {
      bmr,
      tdee,
      bmi,
      budget,
      consumed,
      remainingCalories,
      bonusDeficitCalories,
      waterProgressPct,
    };
  }, [profile, dailyLog]);
}
