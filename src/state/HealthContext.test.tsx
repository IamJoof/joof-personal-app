import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_USER_PROFILE } from '../repositories/healthRepository';
import { InMemoryHealthRepository } from '../repositories/inMemoryHealthRepository';
import type { FoodItem, LoggedFoodItem } from '../types/food';
import { HealthProvider, useHealth } from './HealthContext';
import { useDailySummary } from './useDailySummary';

function createLoggedFood(overrides: Partial<LoggedFoodItem> = {}): LoggedFoodItem {
  return {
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
    loggedAt: '2026-01-02T12:00:00.000Z',
    ...overrides,
  };
}

function createWrapper(repository: InMemoryHealthRepository, initialDateKey = '2026-01-02') {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <HealthProvider repository={repository} initialDateKey={initialDateKey}>
        {children}
      </HealthProvider>
    );
  };
}

describe('HealthContext and useDailySummary', () => {
  it('immediately updates dailyLog, consumed, remainingCalories, and recentLogs on addMealItem and removeMealItem', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(
      () => ({
        health: useHealth(),
        summary: useDailySummary(),
      }),
      { wrapper },
    );

    const initialRemaining = result.current.summary.remainingCalories;
    const item = createLoggedFood();

    act(() => {
      result.current.health.addMealItem('lunch', item);
    });

    expect(result.current.health.dailyLog.meals.lunch).toHaveLength(1);
    expect(result.current.health.dailyLog.meals.lunch[0].id).toBe('logged-1');
    expect(result.current.summary.consumed.calories).toBe(330);
    expect(result.current.summary.remainingCalories).toBe(initialRemaining - 330);

    expect(result.current.health.recentLogs).toHaveLength(7);
    const todayInRecent = result.current.health.recentLogs.find((l) => l.dateKey === '2026-01-02');
    expect(todayInRecent?.meals.lunch).toHaveLength(1);

    act(() => {
      result.current.health.removeMealItem('lunch', 'logged-1');
    });

    expect(result.current.health.dailyLog.meals.lunch).toHaveLength(0);
    expect(result.current.summary.consumed.calories).toBe(0);
    expect(result.current.summary.remainingCalories).toBe(initialRemaining);
    const todayAfterRemove = result.current.health.recentLogs.find(
      (l) => l.dateKey === '2026-01-02',
    );
    expect(todayAfterRemove?.meals.lunch).toHaveLength(0);
  });

  it('updates bonusDeficitCalories without changing remainingCalories on setExerciseCalories', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(
      () => ({
        health: useHealth(),
        summary: useDailySummary(),
      }),
      { wrapper },
    );

    const initialRemaining = result.current.summary.remainingCalories;

    act(() => {
      result.current.health.setExerciseCalories(400);
    });

    expect(result.current.health.dailyLog.exerciseCalories).toBe(400);
    expect(result.current.summary.bonusDeficitCalories).toBe(400);
    expect(result.current.summary.remainingCalories).toBe(initialRemaining);

    act(() => {
      result.current.health.setExerciseCalories(-100);
    });

    expect(result.current.health.dailyLog.exerciseCalories).toBe(0);
    expect(result.current.summary.bonusDeficitCalories).toBe(0);
  });

  it('mutates only the selectedDate when switched to yesterday and leaves today untouched', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(() => useHealth(), { wrapper });
    const item = createLoggedFood({ id: 'yesterday-meal' });

    act(() => {
      result.current.setSelectedDate('2026-01-01');
    });

    act(() => {
      result.current.addMealItem('breakfast', item);
      result.current.addWater(250);
    });

    expect(result.current.selectedDate).toBe('2026-01-01');
    expect(result.current.dailyLog.dateKey).toBe('2026-01-01');
    expect(result.current.dailyLog.meals.breakfast).toHaveLength(1);
    expect(result.current.dailyLog.waterMl).toBe(250);

    const savedYesterday = repository.getDailyLog('2026-01-01');
    const savedToday = repository.getDailyLog('2026-01-02');
    expect(savedYesterday.meals.breakfast).toHaveLength(1);
    expect(savedYesterday.waterMl).toBe(250);
    expect(savedToday.meals.breakfast).toHaveLength(0);
    expect(savedToday.waterMl).toBe(0);
  });

  it('immediately recalculates budget.targetCalories and remainingCalories on updateProfile', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(
      () => ({
        health: useHealth(),
        summary: useDailySummary(),
      }),
      { wrapper },
    );

    act(() => {
      result.current.health.addMealItem('lunch', createLoggedFood());
    });

    const beforeTarget = result.current.summary.budget.targetCalories;
    const beforeRemaining = result.current.summary.remainingCalories;

    act(() => {
      result.current.health.updateProfile({
        ...DEFAULT_USER_PROFILE,
        customTargetCalories: 2400,
      });
    });

    expect(result.current.summary.budget.targetCalories).toBe(2400);
    expect(result.current.summary.budget.targetCalories).not.toBe(beforeTarget);
    expect(result.current.summary.remainingCalories).toBe(2400 - 330);
    expect(result.current.summary.remainingCalories).not.toBe(beforeRemaining);
  });

  it('handles setWeight validation, clearing, water clamping, and custom foods', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(
      () => ({
        health: useHealth(),
        summary: useDailySummary(),
      }),
      { wrapper },
    );

    const initialBmr = result.current.summary.bmr;

    act(() => {
      result.current.health.setWeight(80);
    });
    expect(result.current.health.dailyLog.weightKg).toBe(80);
    expect(result.current.summary.bmr).toBeGreaterThan(initialBmr);

    act(() => {
      result.current.health.setWeight(0);
      result.current.health.setWeight(-5);
      result.current.health.setWeight(Number.NaN);
    });
    expect(result.current.health.dailyLog.weightKg).toBe(80);

    act(() => {
      result.current.health.setWeight(undefined);
    });
    expect(result.current.health.dailyLog.weightKg).toBeUndefined();
    expect(result.current.summary.bmr).toBe(initialBmr);

    act(() => {
      result.current.health.setWater(-50);
    });
    expect(result.current.health.dailyLog.waterMl).toBe(0);

    act(() => {
      result.current.health.setWater(1250);
    });
    expect(result.current.summary.waterProgressPct).toBe(50);

    const customFood: FoodItem = {
      id: 'custom-1',
      name: 'Homemade Shake',
      source: 'custom',
      per100g: { calories: 150, protein: 20, carbs: 10, fat: 3 },
    };

    act(() => {
      result.current.health.addCustomFood(customFood);
    });
    expect(result.current.health.customFoods).toHaveLength(1);
    expect(repository.getCustomFoods()).toHaveLength(1);
  });

  it('sets storageWarning when repository writes fail with quota_exceeded and clears it via clearStorageWarning', () => {
    const repository = new InMemoryHealthRepository({ failWritesWith: 'quota_exceeded' });
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(() => useHealth(), { wrapper });

    expect(result.current.storageWarning).toBeNull();

    act(() => {
      result.current.addWater(250);
    });

    expect(result.current.storageWarning).not.toBeNull();
    expect(result.current.storageWarning?.toLowerCase()).toContain('quota');

    act(() => {
      result.current.clearStorageWarning();
    });

    expect(result.current.storageWarning).toBeNull();
  });

  it('throws a clear error when useHealth is called outside HealthProvider', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => renderHook(() => useHealth())).toThrow(/HealthProvider/);
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('populates recentLogs as the Monday-Sunday week containing selectedDate and exposes earliestHistoryDate', () => {
    const repository = new InMemoryHealthRepository();
    // 2026-01-02 is a Friday; its Mon-Sun week is 2025-12-29 .. 2026-01-04
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(() => useHealth(), { wrapper });

    expect(result.current.recentLogs.map((log) => log.dateKey)).toEqual([
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
    ]);
    // 30-day inclusive window ending 2026-01-02 starts 2025-12-04
    expect(result.current.earliestHistoryDate).toBe('2025-12-04');
  });

  it('clamps setSelectedDate to earliestHistoryDate when attempting to navigate past 30-day history', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(() => useHealth(), { wrapper });

    act(() => {
      result.current.setSelectedDate('2025-11-15');
    });

    expect(result.current.selectedDate).toBe('2025-12-04');
    expect(result.current.dailyLog.dateKey).toBe('2025-12-04');
  });

  it('updates dailyLog, consumed calories, remainingCalories, and recentLogs reactively on updateMealItem', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(
      () => ({
        health: useHealth(),
        summary: useDailySummary(),
      }),
      { wrapper },
    );

    const initialRemaining = result.current.summary.remainingCalories;

    act(() => {
      result.current.health.addMealItem('lunch', createLoggedFood());
    });

    expect(result.current.summary.consumed.calories).toBe(330);
    expect(result.current.summary.remainingCalories).toBe(initialRemaining - 330);

    act(() => {
      result.current.health.updateMealItem('lunch', 'logged-1', 100);
    });

    expect(result.current.health.dailyLog.meals.lunch[0].grams).toBe(100);
    expect(result.current.health.dailyLog.meals.lunch[0].nutrition).toEqual({
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
    });
    expect(result.current.summary.consumed.calories).toBe(165);
    expect(result.current.summary.remainingCalories).toBe(initialRemaining - 165);

    const savedLog = repository.getDailyLog('2026-01-02');
    expect(savedLog.meals.lunch[0].grams).toBe(100);
    expect(savedLog.meals.lunch[0].nutrition.calories).toBe(165);

    const todayInRecent = result.current.health.recentLogs.find((l) => l.dateKey === '2026-01-02');
    expect(todayInRecent?.meals.lunch[0].grams).toBe(100);

    // Invalid grams are ignored without mutating state
    act(() => {
      result.current.health.updateMealItem('lunch', 'logged-1', 0);
      result.current.health.updateMealItem('lunch', 'logged-1', -20);
      result.current.health.updateMealItem('lunch', 'logged-1', Number.NaN);
      result.current.health.updateMealItem('lunch', 'logged-1', 10001);
    });

    expect(result.current.health.dailyLog.meals.lunch[0].grams).toBe(100);
    expect(result.current.summary.consumed.calories).toBe(165);
  });

  it('stores newPortion alongside rescaled grams and nutrition when updateMealItem receives newPortion', () => {
    const repository = new InMemoryHealthRepository();
    const wrapper = createWrapper(repository, '2026-01-02');

    const { result } = renderHook(
      () => ({
        health: useHealth(),
        summary: useDailySummary(),
      }),
      { wrapper },
    );

    act(() => {
      result.current.health.addMealItem('lunch', createLoggedFood());
    });

    const newPortion = {
      quantity: 1.5,
      unitLabel: 'palm portion',
      gramsPerUnit: 100,
      isEstimated: false,
    };

    act(() => {
      result.current.health.updateMealItem('lunch', 'logged-1', 150, newPortion);
    });

    const updated = result.current.health.dailyLog.meals.lunch[0];
    expect(updated.grams).toBe(150);
    expect(updated.nutrition).toEqual({
      calories: 248,
      protein: 46.5,
      carbs: 0,
      fat: 5.4,
    });
    expect(updated.portion).toEqual(newPortion);
    expect(repository.getDailyLog('2026-01-02').meals.lunch[0].portion).toEqual(newPortion);
  });
});
