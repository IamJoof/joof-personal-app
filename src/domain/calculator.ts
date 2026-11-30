import type {
  ActivityLevel,
  BmiCategory,
  BmiResult,
  CalorieBudget,
  GoalType,
  Sex,
} from '../types/health';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const MIN_LOSE_CALORIES = 1200;
const LOSE_DEFICIT = 500;
const GAIN_SURPLUS = 300;

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function classifyBmi(bmi: number): BmiCategory {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

export function calculateBMR(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: Sex,
): number {
  if (!isPositiveFinite(weightKg) || !isPositiveFinite(heightCm) || !isPositiveFinite(age)) {
    return 0;
  }

  const sexOffset = sex === 'male' ? 5 : -161;
  const rawBmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset;
  return Math.max(0, Math.round(rawBmr));
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  if (!isPositiveFinite(bmr)) {
    return 0;
  }

  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateBMI(weightKg: number, heightCm: number): BmiResult {
  if (!isPositiveFinite(weightKg) || !isPositiveFinite(heightCm)) {
    return {
      value: 0,
      category: 'underweight',
      healthyMinKg: 0,
      healthyMaxKg: 0,
    };
  }

  const heightM = heightCm / 100;
  const heightMSquared = heightM * heightM;
  const value = round1(weightKg / heightMSquared);

  return {
    value,
    category: classifyBmi(value),
    healthyMinKg: round1(18.5 * heightMSquared),
    healthyMaxKg: round1(24.9 * heightMSquared),
  };
}

export function calculateCalorieBudget(
  tdee: number,
  goalType: GoalType,
  customTargetCalories?: number,
): CalorieBudget {
  const safeTdee = isPositiveFinite(tdee) ? Math.round(tdee) : 0;

  let targetCalories: number;
  if (customTargetCalories !== undefined && isPositiveFinite(customTargetCalories)) {
    targetCalories = Math.round(customTargetCalories);
  } else if (goalType === 'lose') {
    targetCalories = safeTdee > 0 ? Math.max(MIN_LOSE_CALORIES, safeTdee - LOSE_DEFICIT) : 0;
  } else if (goalType === 'gain') {
    targetCalories = safeTdee > 0 ? safeTdee + GAIN_SURPLUS : 0;
  } else {
    targetCalories = safeTdee;
  }

  return {
    targetCalories,
    deficitOrSurplus: targetCalories - safeTdee,
  };
}

export function calculateRemainingCalories(
  targetCalories: number,
  consumedCalories: number,
): number {
  const safeTarget = Number.isFinite(targetCalories) && targetCalories > 0 ? targetCalories : 0;
  const safeConsumed =
    Number.isFinite(consumedCalories) && consumedCalories > 0 ? consumedCalories : 0;

  return Math.max(0, Math.round(safeTarget - safeConsumed));
}
