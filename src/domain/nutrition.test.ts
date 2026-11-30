import { describe, expect, it } from 'vitest';
import type { LoggedFoodItem, NutritionTotals } from '../types/food';
import type { DailyMeals } from '../types/health';
import {
  clampNonNegative,
  rescaleLoggedFoodByGrams,
  scaleNutritionByGrams,
  sumDailyNutrition,
  sumMealNutrition,
} from './nutrition';

describe('clampNonNegative', () => {
  it('returns 0 for negative or non-finite values', () => {
    expect(clampNonNegative(-10)).toBe(0);
    expect(clampNonNegative(NaN)).toBe(0);
    expect(clampNonNegative(Infinity)).toBe(0);
    expect(clampNonNegative(-Infinity)).toBe(0);
  });

  it('preserves non-negative values and applies optional finite max', () => {
    expect(clampNonNegative(0)).toBe(0);
    expect(clampNonNegative(42.5)).toBe(42.5);
    expect(clampNonNegative(150, 100)).toBe(100);
    expect(clampNonNegative(50, 100)).toBe(50);
    expect(clampNonNegative(50, NaN)).toBe(50);
  });
});

describe('scaleNutritionByGrams', () => {
  const chickenPer100g: NutritionTotals = {
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
  };

  it('scales nutrition accurately for 50g, 100g, 150g, and 200g', () => {
    expect(scaleNutritionByGrams(chickenPer100g, 50)).toEqual({
      calories: 83,
      protein: 15.5,
      carbs: 0,
      fat: 1.8,
    });
    expect(scaleNutritionByGrams(chickenPer100g, 100)).toEqual({
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
    });
    expect(scaleNutritionByGrams(chickenPer100g, 150)).toEqual({
      calories: 248,
      protein: 46.5,
      carbs: 0,
      fat: 5.4,
    });
    expect(scaleNutritionByGrams(chickenPer100g, 200)).toEqual({
      calories: 330,
      protein: 62,
      carbs: 0,
      fat: 7.2,
    });
  });

  it('returns zeroed totals for 0g, negative grams, NaN, or Infinity', () => {
    const zero = { calories: 0, protein: 0, carbs: 0, fat: 0 };
    expect(scaleNutritionByGrams(chickenPer100g, 0)).toEqual(zero);
    expect(scaleNutritionByGrams(chickenPer100g, -50)).toEqual(zero);
    expect(scaleNutritionByGrams(chickenPer100g, NaN)).toEqual(zero);
    expect(scaleNutritionByGrams(chickenPer100g, Infinity)).toEqual(zero);
  });

  it('clamps negative or non-finite per100g fields to 0', () => {
    expect(
      scaleNutritionByGrams(
        { calories: NaN, protein: -5, carbs: Infinity, fat: 2.5 },
        200,
      ),
    ).toEqual({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 5,
    });
  });
});

function makeLoggedItem(id: string, nutrition: NutritionTotals): LoggedFoodItem {
  return {
    id,
    foodId: `food-${id}`,
    name: `Food ${id}`,
    grams: 100,
    nutrition,
    loggedAt: '2026-11-30T08:00:00Z',
  };
}

describe('sumMealNutrition', () => {
  it('returns zero totals for empty meal list', () => {
    expect(sumMealNutrition([])).toEqual({
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    });
  });

  it('sums calories and macros with rounding', () => {
    const items: LoggedFoodItem[] = [
      makeLoggedItem('1', { calories: 250.4, protein: 20.15, carbs: 30.1, fat: 8.2 }),
      makeLoggedItem('2', { calories: 149.4, protein: 10.21, carbs: 15.25, fat: 4.14 }),
    ];
    expect(sumMealNutrition(items)).toEqual({
      calories: 400,
      protein: 30.4,
      carbs: 45.4,
      fat: 12.3,
    });
  });
});

describe('sumDailyNutrition', () => {
  it('combines breakfast, lunch, dinner, and snacks accurately', () => {
    const meals: DailyMeals = {
      breakfast: [makeLoggedItem('b1', { calories: 350, protein: 22.5, carbs: 40.2, fat: 10.1 })],
      lunch: [makeLoggedItem('l1', { calories: 600, protein: 45.3, carbs: 55.4, fat: 18.6 })],
      dinner: [makeLoggedItem('d1', { calories: 520, protein: 38.2, carbs: 48.1, fat: 15.2 })],
      snacks: [makeLoggedItem('s1', { calories: 180, protein: 8.4, carbs: 21.3, fat: 6.1 })],
    };

    expect(sumDailyNutrition(meals)).toEqual({
      calories: 1650,
      protein: 114.4,
      carbs: 165,
      fat: 50,
    });
  });
});

describe('rescaleLoggedFoodByGrams', () => {
  const chicken200g: LoggedFoodItem = {
    id: 'logged-1',
    foodId: 'food-chicken',
    name: 'Chicken Breast',
    grams: 200,
    nutrition: {
      calories: 330,
      protein: 62,
      carbs: 0,
      fat: 7.2,
    },
    loggedAt: '2026-11-30T12:00:00Z',
  };

  it('rescales calories and macros accurately when scaling down or up', () => {
    expect(rescaleLoggedFoodByGrams(chicken200g, 100)).toEqual({
      ...chicken200g,
      grams: 100,
      nutrition: {
        calories: 165,
        protein: 31,
        carbs: 0,
        fat: 3.6,
      },
    });

    expect(rescaleLoggedFoodByGrams(chicken200g, 300)).toEqual({
      ...chicken200g,
      grams: 300,
      nutrition: {
        calories: 495,
        protein: 93,
        carbs: 0,
        fat: 10.8,
      },
    });
  });

  it('returns the item unchanged for invalid newGrams or non-positive existing grams', () => {
    expect(rescaleLoggedFoodByGrams(chicken200g, 0)).toBe(chicken200g);
    expect(rescaleLoggedFoodByGrams(chicken200g, -50)).toBe(chicken200g);
    expect(rescaleLoggedFoodByGrams(chicken200g, Number.NaN)).toBe(chicken200g);
    expect(rescaleLoggedFoodByGrams(chicken200g, Number.POSITIVE_INFINITY)).toBe(chicken200g);

    const zeroGramItem: LoggedFoodItem = { ...chicken200g, grams: 0 };
    expect(rescaleLoggedFoodByGrams(zeroGramItem, 100)).toBe(zeroGramItem);
  });
});
