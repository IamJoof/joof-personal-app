import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  createEmptyDailyLog,
  DEFAULT_USER_PROFILE,
} from '../../repositories/healthRepository';
import { InMemoryHealthRepository } from '../../repositories/inMemoryHealthRepository';
import { HealthProvider } from '../../state/HealthContext';
import type { DailyLog } from '../../types/health';
import { AnalyticsView } from './AnalyticsView';

function createLogWithMeal(
  dateKey: string,
  calories: number,
  protein: number,
  carbs: number,
  fat: number,
  weightKg?: number,
): DailyLog {
  const log = createEmptyDailyLog(dateKey);
  return {
    ...log,
    weightKg,
    meals: {
      ...log.meals,
      lunch: [
        {
          id: `item-${dateKey}`,
          foodId: 'food-1',
          name: 'Test Meal',
          grams: 200,
          nutrition: { calories, protein, carbs, fat },
          loggedAt: `${dateKey}T12:00:00.000Z`,
        },
      ],
    },
  };
}

describe('AnalyticsView', () => {
  it('renders Monday-Sunday weekly calorie summary, macro completion breakdown, and WHO BMI category with healthy weight bracket', () => {
    // 2026-01-07 is a Wednesday; its Mon-Sun week is 2026-01-05 (Mon) .. 2026-01-11 (Sun)
    const repository = new InMemoryHealthRepository({
      initialProfile: {
        ...DEFAULT_USER_PROFILE,
        heightCm: 170,
        weightKg: 70,
        customTargetCalories: 2000,
      },
      initialLogs: {
        '2026-01-05': createLogWithMeal('2026-01-05', 1400, 100, 140, 45),
        '2026-01-07': createLogWithMeal('2026-01-07', 1000, 75, 100, 33.5, 68),
      },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-07">
        <AnalyticsView />
      </HealthProvider>,
    );

    // Weekly calorie summary: (1400 + 0 + 1000 + 0 + 0 + 0 + 0) / 7 = 342.857 -> 343 kcal avg
    expect(screen.getByText(/Weekly Calorie Intake/i)).toBeInTheDocument();
    expect(screen.getByText(/343 kcal/i)).toBeInTheDocument();
    expect(screen.getByText(/1400 kcal/i)).toBeInTheDocument();
    expect(screen.getByText(/1000 kcal/i)).toBeInTheDocument();

    // Breakdown list must start on Monday and end on Sunday
    const breakdownList = screen.getByRole('list', { name: /weekly calorie breakdown/i });
    const items = within(breakdownList).getAllByRole('listitem');
    expect(items).toHaveLength(7);
    expect(items[0]).toHaveTextContent(/Mon/i);
    expect(items[6]).toHaveTextContent(/Sun/i);

    // Macro completion for 2000 kcal target:
    // Protein: 30% / 4 = 150g target, 75g consumed -> 50%
    // Carbs: 40% / 4 = 200g target, 100g consumed -> 50%
    // Fat: 30% / 9 = 67g target, 33.5g consumed -> 50%
    expect(screen.getByText('Protein')).toBeInTheDocument();
    expect(screen.getByText(/75g \/ 150g/i)).toBeInTheDocument();
    expect(screen.getByText('Carbs')).toBeInTheDocument();
    expect(screen.getByText(/100g \/ 200g/i)).toBeInTheDocument();
    expect(screen.getByText('Fat')).toBeInTheDocument();
    expect(screen.getByText(/33\.5g \/ 67g/i)).toBeInTheDocument();
    expect(screen.getAllByText('50%')).toHaveLength(3);

    // BMI & Health Trajectory for effective weight 68 kg and height 170 cm:
    // BMI = 68 / (1.7^2) = 23.5 -> normal; healthy bracket: 53.5–72 kg
    expect(screen.getByText('23.5')).toBeInTheDocument();
    expect(screen.getByText(/normal/i)).toBeInTheDocument();
    expect(screen.getByText(/53\.5–72 kg/)).toBeInTheDocument();
    expect(screen.getByText(/68 kg/)).toBeInTheDocument();
  });

  it('navigates weeks with Previous week and Next week while respecting the 30-day history limit', () => {
    // 2026-11-30 is Monday; earliestHistoryDate is 2026-11-01
    const repository = new InMemoryHealthRepository({
      initialLogs: {
        '2026-11-23': createLogWithMeal('2026-11-23', 1800, 120, 180, 60),
      },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-11-30">
        <AnalyticsView />
      </HealthProvider>,
    );

    const prevWeekButton = screen.getByRole('button', { name: 'Previous week' });
    const nextWeekButton = screen.getByRole('button', { name: 'Next week' });

    // Current week includes today -> Next week disabled, Previous week enabled
    expect(nextWeekButton).toBeDisabled();
    expect(prevWeekButton).not.toBeDisabled();

    // Step back 1 week: 2026-11-23 .. 2026-11-29
    fireEvent.click(prevWeekButton);
    expect(screen.getByText(/1800 kcal/i)).toBeInTheDocument();
    expect(nextWeekButton).not.toBeDisabled();

    // Step back 3 more weeks: 2026-11-16 -> 2026-11-09 -> 2026-11-02
    fireEvent.click(prevWeekButton);
    fireEvent.click(prevWeekButton);
    fireEvent.click(prevWeekButton);

    // Stepping back again would go to 2026-10-26 (< 2026-11-01), so Previous week is disabled
    expect(prevWeekButton).toBeDisabled();

    // Stepping forward re-enables Previous week
    fireEvent.click(nextWeekButton);
    expect(prevWeekButton).not.toBeDisabled();
  });
});
