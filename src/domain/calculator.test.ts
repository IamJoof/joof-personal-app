import { describe, expect, it } from 'vitest';
import {
  calculateBMI,
  calculateBMR,
  calculateCalorieBudget,
  calculateRemainingCalories,
  calculateTDEE,
} from './calculator';

describe('calculateBMR', () => {
  it('calculates Mifflin-St Jeor BMR for males', () => {
    expect(calculateBMR(75, 175, 30, 'male')).toBe(1699);
  });

  it('calculates Mifflin-St Jeor BMR for females', () => {
    expect(calculateBMR(60, 165, 28, 'female')).toBe(1330);
  });

  it('returns 0 for zero, negative, NaN, or Infinity inputs', () => {
    expect(calculateBMR(0, 175, 30, 'male')).toBe(0);
    expect(calculateBMR(-10, 175, 30, 'male')).toBe(0);
    expect(calculateBMR(75, 0, 30, 'male')).toBe(0);
    expect(calculateBMR(75, -175, 30, 'male')).toBe(0);
    expect(calculateBMR(75, 175, 0, 'male')).toBe(0);
    expect(calculateBMR(75, 175, -5, 'male')).toBe(0);
    expect(calculateBMR(NaN, 175, 30, 'male')).toBe(0);
    expect(calculateBMR(75, Infinity, 30, 'female')).toBe(0);
    expect(calculateBMR(75, 175, Number.NEGATIVE_INFINITY, 'female')).toBe(0);
  });
});

describe('calculateTDEE', () => {
  it('applies all 5 activity multipliers accurately', () => {
    const bmr = 1700;
    expect(calculateTDEE(bmr, 'sedentary')).toBe(2040);
    expect(calculateTDEE(bmr, 'light')).toBe(2338);
    expect(calculateTDEE(bmr, 'moderate')).toBe(2635);
    expect(calculateTDEE(bmr, 'active')).toBe(2933);
    expect(calculateTDEE(bmr, 'very_active')).toBe(3230);
  });

  it('returns 0 for invalid BMR inputs', () => {
    expect(calculateTDEE(0, 'moderate')).toBe(0);
    expect(calculateTDEE(-10, 'moderate')).toBe(0);
    expect(calculateTDEE(NaN, 'moderate')).toBe(0);
    expect(calculateTDEE(Infinity, 'moderate')).toBe(0);
  });
});

describe('calculateBMI', () => {
  it('classifies all 4 WHO BMI categories and computes healthy weight range', () => {
    // Underweight: 50kg / 1.75^2 = 16.326... -> 16.3
    const underweight = calculateBMI(50, 175);
    expect(underweight).toEqual({
      value: 16.3,
      category: 'underweight',
      healthyMinKg: 56.7,
      healthyMaxKg: 76.3,
    });

    // Normal: 70kg / 1.75^2 = 22.857... -> 22.9
    const normal = calculateBMI(70, 175);
    expect(normal).toEqual({
      value: 22.9,
      category: 'normal',
      healthyMinKg: 56.7,
      healthyMaxKg: 76.3,
    });

    // Overweight: 85kg / 1.75^2 = 27.755... -> 27.8
    const overweight = calculateBMI(85, 175);
    expect(overweight).toEqual({
      value: 27.8,
      category: 'overweight',
      healthyMinKg: 56.7,
      healthyMaxKg: 76.3,
    });

    // Obese: 100kg / 1.75^2 = 32.653... -> 32.7
    const obese = calculateBMI(100, 175);
    expect(obese).toEqual({
      value: 32.7,
      category: 'obese',
      healthyMinKg: 56.7,
      healthyMaxKg: 76.3,
    });
  });

  it('returns zeroed fallback for invalid inputs', () => {
    const fallback = { value: 0, category: 'underweight', healthyMinKg: 0, healthyMaxKg: 0 };
    expect(calculateBMI(0, 175)).toEqual(fallback);
    expect(calculateBMI(-10, 175)).toEqual(fallback);
    expect(calculateBMI(75, 0)).toEqual(fallback);
    expect(calculateBMI(NaN, 175)).toEqual(fallback);
    expect(calculateBMI(75, Infinity)).toEqual(fallback);
  });
});

describe('calculateCalorieBudget', () => {
  it('computes lose, maintain, and gain budgets', () => {
    expect(calculateCalorieBudget(2200, 'lose')).toEqual({
      targetCalories: 1700,
      deficitOrSurplus: -500,
    });
    expect(calculateCalorieBudget(2200, 'maintain')).toEqual({
      targetCalories: 2200,
      deficitOrSurplus: 0,
    });
    expect(calculateCalorieBudget(2200, 'gain')).toEqual({
      targetCalories: 2500,
      deficitOrSurplus: 300,
    });
  });

  it('enforces the 1200 kcal floor for lose goal', () => {
    expect(calculateCalorieBudget(1500, 'lose')).toEqual({
      targetCalories: 1200,
      deficitOrSurplus: -300,
    });
  });

  it('supports customTargetCalories override', () => {
    expect(calculateCalorieBudget(2200, 'lose', 1850.4)).toEqual({
      targetCalories: 1850,
      deficitOrSurplus: -350,
    });
  });

  it('handles invalid TDEE and invalid customTargetCalories safely', () => {
    expect(calculateCalorieBudget(0, 'lose')).toEqual({
      targetCalories: 0,
      deficitOrSurplus: 0,
    });
    expect(calculateCalorieBudget(-500, 'gain')).toEqual({
      targetCalories: 0,
      deficitOrSurplus: 0,
    });
    expect(calculateCalorieBudget(NaN, 'maintain')).toEqual({
      targetCalories: 0,
      deficitOrSurplus: 0,
    });
    expect(calculateCalorieBudget(Infinity, 'lose')).toEqual({
      targetCalories: 0,
      deficitOrSurplus: 0,
    });
    expect(calculateCalorieBudget(2000, 'lose', 0)).toEqual({
      targetCalories: 1500,
      deficitOrSurplus: -500,
    });
    expect(calculateCalorieBudget(2000, 'lose', NaN)).toEqual({
      targetCalories: 1500,
      deficitOrSurplus: -500,
    });
  });
});

describe('calculateRemainingCalories', () => {
  it('enforces strict bonus deficit invariant without exercise add-back', () => {
    expect(calculateRemainingCalories(1800, 1200)).toBe(600);
    expect(calculateRemainingCalories(1800, 2100)).toBe(0);
  });

  it('clamps non-finite and negative inputs to 0 without producing NaN', () => {
    expect(calculateRemainingCalories(NaN, 500)).toBe(0);
    expect(calculateRemainingCalories(1800, NaN)).toBe(1800);
    expect(calculateRemainingCalories(-100, 500)).toBe(0);
    expect(calculateRemainingCalories(1800, -50)).toBe(1800);
    expect(calculateRemainingCalories(Infinity, 100)).toBe(0);
  });
});
