import { describe, expect, it } from 'vitest';
import type { FoodItem, LoggedFoodItem } from '../types/food';
import {
  buildCustomFoodFromServing,
  calculateGramsFromPortion,
  ESTIMATED_SERVINGS,
  formatPortionSummary,
  getAvailableServings,
  GRAM_SERVING,
  resolveLoggedPortion,
} from './portion';

const baseFood: FoodItem = {
  id: 'food-1',
  name: 'White Rice',
  source: 'seed',
  per100g: { calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3 },
};

const baseLoggedItem: LoggedFoodItem = {
  id: 'log-1',
  foodId: 'food-1',
  name: 'White Rice',
  grams: 158,
  nutrition: { calories: 205, protein: 4.3, carbs: 44.6, fat: 0.5 },
  loggedAt: '2026-11-30T12:00:00.000Z',
};

describe('portion domain', () => {
  describe('getAvailableServings', () => {
    it('returns verified servings followed by gram option when food has servings', () => {
      const foodWithServings: FoodItem = {
        ...baseFood,
        servings: [
          { id: 'cup-cooked', label: 'cup cooked', grams: 158, isEstimated: false },
          { id: 'bowl', label: 'bowl', grams: 250, isEstimated: false },
        ],
      };

      const options = getAvailableServings(foodWithServings);

      expect(options).toEqual([
        { id: 'cup-cooked', label: 'cup cooked', grams: 158, isEstimated: false },
        { id: 'bowl', label: 'bowl', grams: 250, isEstimated: false },
        GRAM_SERVING,
      ]);
    });

    it('returns estimated servings followed by gram option when food has no servings', () => {
      expect(getAvailableServings(baseFood)).toEqual([...ESTIMATED_SERVINGS, GRAM_SERVING]);
      expect(getAvailableServings({ ...baseFood, servings: [] })).toEqual([
        ...ESTIMATED_SERVINGS,
        GRAM_SERVING,
      ]);
    });
  });

  describe('resolveLoggedPortion', () => {
    it('returns the stored portion when valid', () => {
      const item: LoggedFoodItem = {
        ...baseLoggedItem,
        portion: {
          quantity: 1,
          unitLabel: 'cup cooked',
          gramsPerUnit: 158,
          isEstimated: false,
        },
      };

      expect(resolveLoggedPortion(item)).toEqual({
        quantity: 1,
        unitLabel: 'cup cooked',
        gramsPerUnit: 158,
        isEstimated: false,
      });
    });

    it('falls back to gram portion for legacy gram-only items', () => {
      expect(resolveLoggedPortion(baseLoggedItem)).toEqual({
        quantity: 158,
        unitLabel: 'g',
        gramsPerUnit: 1,
        isEstimated: false,
      });
    });

    it('falls back to gram portion when stored portion is invalid', () => {
      const invalidPortionItem: LoggedFoodItem = {
        ...baseLoggedItem,
        portion: {
          quantity: 0,
          unitLabel: '   ',
          gramsPerUnit: -10,
          isEstimated: true,
        },
      };

      expect(resolveLoggedPortion(invalidPortionItem)).toEqual({
        quantity: 158,
        unitLabel: 'g',
        gramsPerUnit: 1,
        isEstimated: false,
      });
    });
  });

  describe('calculateGramsFromPortion', () => {
    it('multiplies quantity by gramsPerUnit rounded to 1 decimal place', () => {
      expect(calculateGramsFromPortion(1, 158)).toBe(158);
      expect(calculateGramsFromPortion(1.5, 100)).toBe(150);
      expect(calculateGramsFromPortion(0.33, 100)).toBe(33);
      expect(calculateGramsFromPortion(1.25, 15.5)).toBe(19.4);
    });

    it('returns 0 for non-positive or non-finite inputs', () => {
      expect(calculateGramsFromPortion(0, 100)).toBe(0);
      expect(calculateGramsFromPortion(-2, 100)).toBe(0);
      expect(calculateGramsFromPortion(1, 0)).toBe(0);
      expect(calculateGramsFromPortion(1, -50)).toBe(0);
      expect(calculateGramsFromPortion(Number.NaN, 100)).toBe(0);
      expect(calculateGramsFromPortion(1, Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe('formatPortionSummary', () => {
    it('formats gram-only items as "<grams>g"', () => {
      expect(formatPortionSummary(baseLoggedItem)).toBe('158g');
      expect(
        formatPortionSummary({
          ...baseLoggedItem,
          grams: 120,
          portion: { quantity: 120, unitLabel: 'g', gramsPerUnit: 1, isEstimated: false },
        }),
      ).toBe('120g');
    });

    it('formats household portions with rounded gram equivalent', () => {
      expect(
        formatPortionSummary({
          ...baseLoggedItem,
          grams: 158,
          portion: { quantity: 1, unitLabel: 'cup', gramsPerUnit: 158, isEstimated: false },
        }),
      ).toBe('1 cup (~158g)');

      expect(
        formatPortionSummary({
          ...baseLoggedItem,
          grams: 150.4,
          portion: { quantity: 1.5, unitLabel: 'serving', gramsPerUnit: 100, isEstimated: true },
        }),
      ).toBe('1.5 serving (~150g)');
    });
  });

  describe('buildCustomFoodFromServing', () => {
    it('normalizes serving nutrition to per100g and attaches a verified custom serving', () => {
      const food = buildCustomFoodFromServing({
        id: 'custom-protein-scoop',
        name: '  Vanilla Whey  ',
        unitLabel: '  scoop ',
        servingGrams: 30,
        servingNutrition: {
          calories: 120,
          protein: 24,
          carbs: 3,
          fat: 1.5,
        },
      });

      expect(food).toEqual({
        id: 'custom-protein-scoop',
        name: 'Vanilla Whey',
        source: 'custom',
        per100g: {
          calories: 400,
          protein: 80,
          carbs: 10,
          fat: 5,
        },
        servings: [
          {
            id: 'custom-serving',
            label: 'scoop',
            grams: 30,
            isEstimated: false,
          },
        ],
      });
    });

    it('falls back safely when servingGrams or unitLabel is invalid', () => {
      const food = buildCustomFoodFromServing({
        id: 'custom-safe',
        name: 'Mystery Bowl',
        unitLabel: '   ',
        servingGrams: 0,
        servingNutrition: {
          calories: -50,
          protein: 20,
          carbs: 30,
          fat: 10,
        },
      });

      expect(food.per100g).toEqual({
        calories: 0,
        protein: 20,
        carbs: 30,
        fat: 10,
      });
      expect(food.servings).toEqual([
        {
          id: 'custom-serving',
          label: 'serving',
          grams: 100,
          isEstimated: false,
        },
      ]);
    });
  });
});
