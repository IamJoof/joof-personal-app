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

  it('selects weeks via dropdown formatted as Day - Month - Year within the 30-day history window', () => {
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

    const weekSelect = screen.getByRole('combobox', { name: 'Select week' }) as HTMLSelectElement;
    const optionLabels = Array.from(weekSelect.options).map((opt) => opt.text);

    expect(optionLabels).toEqual([
      '2 - Nov - 2026',
      '9 - Nov - 2026',
      '16 - Nov - 2026',
      '23 - Nov - 2026',
      '30 - Nov - 2026',
    ]);
    expect(weekSelect.value).toBe('2026-11-30');

    // Selecting 23 - Nov - 2026 loads that week's 1800 kcal intake
    fireEvent.change(weekSelect, { target: { value: '2026-11-23' } });
    expect(weekSelect.value).toBe('2026-11-23');
    expect(screen.getByText(/1800 kcal/i)).toBeInTheDocument();
  });

  it('defaults to Calories view and toggles to Weight Trend showing 30-day Latest and 30d Change, then back to Calories', () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: {
        ...DEFAULT_USER_PROFILE,
        heightCm: 175,
        weightKg: 70,
      },
      initialLogs: {
        '2026-11-10': createLogWithMeal('2026-11-10', 1800, 120, 180, 60, 70.5),
        '2026-11-30': createLogWithMeal('2026-11-30', 1600, 110, 160, 55, 69.7),
      },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-11-30">
        <AnalyticsView />
      </HealthProvider>,
    );

    const caloriesButton = screen.getByRole('button', { name: 'Calories' });
    const weightButton = screen.getByRole('button', { name: 'Weight Trend' });

    expect(caloriesButton).toHaveAttribute('aria-pressed', 'true');
    expect(weightButton).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/Weekly Calorie Intake/i)).toBeInTheDocument();

    fireEvent.click(weightButton);

    expect(screen.getByRole('button', { name: 'Calories' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Weight Trend' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const weightSection = screen.getByRole('region', { name: 'Weight Trend' });
    expect(within(weightSection).getByText(/Weight Trend \(30 Days\)/i)).toBeInTheDocument();
    expect(within(weightSection).getByText('69.7 kg')).toBeInTheDocument();
    expect(within(weightSection).getByText('-0.8 kg')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Calories' }));
    expect(screen.getByText(/Weekly Calorie Intake/i)).toBeInTheDocument();
  });

  it('shows empty state in Weight Trend when 0 weight entries are logged in the 30-day window', () => {
    const repository = new InMemoryHealthRepository({
      initialLogs: {},
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-11-30">
        <AnalyticsView />
      </HealthProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Weight Trend' }));

    expect(screen.getByText(/Weight Trend \(30 Days\)/i)).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText(/no weight entries logged in the last 30 days/i)).toBeInTheDocument();
  });

  it('shows single-point state in Weight Trend when only 1 weight entry is logged in the 30-day window', () => {
    const repository = new InMemoryHealthRepository({
      initialLogs: {
        '2026-11-28': createLogWithMeal('2026-11-28', 1500, 100, 150, 50, 71.2),
      },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-11-30">
        <AnalyticsView />
      </HealthProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Weight Trend' }));

    expect(screen.getByText(/Weight Trend \(30 Days\)/i)).toBeInTheDocument();
    expect(screen.getAllByText(/71\.2 kg/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/log one more weigh-in to plot your 30-day trend line/i)).toBeInTheDocument();
  });
});
