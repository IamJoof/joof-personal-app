import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createEmptyDailyLog, DEFAULT_USER_PROFILE } from '../../repositories/healthRepository';
import { InMemoryHealthRepository } from '../../repositories/inMemoryHealthRepository';
import { HealthProvider } from '../../state/HealthContext';
import type { LoggedFoodItem } from '../../types/food';
import { AppShell } from '../layout/AppShell';
import { Dashboard } from './Dashboard';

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

describe('Dashboard and AppShell', () => {
  it('renders 2x2 pastel metric tiles and all 4 meal sections', () => {
    const repository = new InMemoryHealthRepository();
    const onOpenMeasurer = vi.fn();

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={onOpenMeasurer} />
      </HealthProvider>,
    );

    expect(screen.getByText('Calories')).toBeInTheDocument();
    expect(screen.getByText('Water')).toBeInTheDocument();
    expect(screen.getByText('Scale Weight')).toBeInTheDocument();
    expect(screen.getByText('Burned Exercise')).toBeInTheDocument();
    expect(screen.getByText('Bonus deficit')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Breakfast' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Lunch' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Dinner' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Snacks' })).toBeInTheDocument();
  });

  it('increments water by 250 ml when clicking +250ml on the Water tile', () => {
    const repository = new InMemoryHealthRepository();

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    expect(screen.getByText(`0 / ${DEFAULT_USER_PROFILE.waterTargetMl} ml`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add 250ml water' }));

    expect(screen.getByText(`250 / ${DEFAULT_USER_PROFILE.waterTargetMl} ml`)).toBeInTheDocument();
    expect(repository.getDailyLog('2026-01-02').waterMl).toBe(250);
  });

  it('logs 300 kcal exercise via QuickLogModal without changing Remaining calories', () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    expect(screen.getByText('Remaining: 2000 kcal')).toBeInTheDocument();
    const exerciseButton = screen.getByRole('button', { name: /Burned Exercise/i });
    expect(within(exerciseButton).getByText('0 kcal')).toBeInTheDocument();

    fireEvent.click(exerciseButton);

    const dialog = screen.getByRole('dialog');
    const input = within(dialog).getByLabelText(/Exercise calories/i);
    fireEvent.change(input, { target: { value: '300' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(exerciseButton).getByText('300 kcal')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 2000 kcal')).toBeInTheDocument();
  });

  it('rejects negative and invalid numbers in QuickLogModal without mutating state', () => {
    const repository = new InMemoryHealthRepository();

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Burned Exercise/i }));

    const dialog = screen.getByRole('dialog');
    const input = within(dialog).getByLabelText(/Exercise calories/i);
    fireEvent.change(input, { target: { value: '-50' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Save/i }));

    expect(within(dialog).getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(repository.getDailyLog('2026-01-02').exerciseCalories).toBe(0);
  });

  it('switches to yesterday on Previous day and isolates water edits from today', () => {
    const yesterdayLog = createEmptyDailyLog('2026-01-01');
    yesterdayLog.waterMl = 500;
    yesterdayLog.meals.breakfast.push(
      createLoggedFood({
        id: 'y-oats',
        name: 'Oatmeal',
        grams: 100,
        nutrition: { calories: 350, protein: 12, carbs: 60, fat: 7 },
      }),
    );

    const repository = new InMemoryHealthRepository({
      initialLogs: {
        '2026-01-01': yesterdayLog,
      },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    expect(screen.getByText(`0 / ${DEFAULT_USER_PROFILE.waterTargetMl} ml`)).toBeInTheDocument();
    expect(screen.queryByText('Oatmeal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));

    const mealsSection = screen.getByRole('region', { name: 'Meals' });
    expect(screen.getByText('2026-01-01')).toBeInTheDocument();
    expect(within(mealsSection).getByText('Oatmeal')).toBeInTheDocument();
    expect(screen.getByText(`500 / ${DEFAULT_USER_PROFILE.waterTargetMl} ml`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add 250ml water' }));
    expect(screen.getByText(`750 / ${DEFAULT_USER_PROFILE.waterTargetMl} ml`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
    expect(screen.getByText(`0 / ${DEFAULT_USER_PROFILE.waterTargetMl} ml`)).toBeInTheDocument();
    expect(repository.getDailyLog('2026-01-01').waterMl).toBe(750);
    expect(repository.getDailyLog('2026-01-02').waterMl).toBe(0);
  });

  it('updates meal and remaining calories immediately when removing a logged meal item', () => {
    const todayLog = createEmptyDailyLog('2026-01-02');
    todayLog.meals.lunch.push(createLoggedFood());

    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
      initialLogs: { '2026-01-02': todayLog },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    const mealsSection = screen.getByRole('region', { name: 'Meals' });
    expect(within(mealsSection).getByText('Chicken Breast')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 1670 kcal')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Remove Chicken Breast' }));

    // Item should remain until confirmed; Cancel dismisses confirmation without deleting
    expect(within(mealsSection).getByText('Chicken Breast')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel remove Chicken Breast' }));
    expect(within(mealsSection).getByText('Chicken Breast')).toBeInTheDocument();

    // Confirming deletion removes the item and updates remaining calories
    fireEvent.click(screen.getByRole('button', { name: 'Remove Chicken Breast' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm remove Chicken Breast' }));

    expect(screen.queryByText('Chicken Breast')).not.toBeInTheDocument();
    expect(screen.getByText('Remaining: 2000 kcal')).toBeInTheDocument();
  });

  it('displays the storage warning banner in AppShell when triggered and dismisses it on click', () => {
    const repository = new InMemoryHealthRepository({ failWritesWith: 'quota_exceeded' });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <AppShell activeTab="dashboard" onTabChange={vi.fn()}>
          <Dashboard onOpenMeasurer={vi.fn()} />
        </AppShell>
      </HealthProvider>,
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add 250ml water' }));

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/quota/i);

    fireEvent.click(within(alert).getByRole('button', { name: /Dismiss/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('disables Previous day when reaching the 30-day earliest history boundary', () => {
    const repository = new InMemoryHealthRepository();

    render(
      <HealthProvider repository={repository} initialDateKey="2026-11-30">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    const prevButton = screen.getByRole('button', { name: 'Previous day' });
    expect(prevButton).not.toBeDisabled();

    // 29 steps back from 2026-11-30 reaches 2026-11-01 (earliestHistoryDate)
    for (let i = 0; i < 29; i += 1) {
      fireEvent.click(prevButton);
    }

    expect(screen.getByText('2026-11-01')).toBeInTheDocument();
    expect(prevButton).toBeDisabled();
  });

  it('edits logged meal grams with old-to-new confirmation and updates remaining calories immediately', () => {
    const todayLog = createEmptyDailyLog('2026-01-02');
    todayLog.meals.lunch.push(createLoggedFood());

    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
      initialLogs: { '2026-01-02': todayLog },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    expect(screen.getByText('200g · 330 kcal')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 1670 kcal')).toBeInTheDocument();

    // Open inline grams editor
    fireEvent.click(screen.getByRole('button', { name: 'Edit Chicken Breast' }));
    const gramsInput = screen.getByLabelText('Edit grams for Chicken Breast');
    expect(gramsInput).toHaveValue(200);

    // Enter 100g and review change -> shows Old -> New confirmation
    fireEvent.change(gramsInput, { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review Change' }));

    expect(
      screen.getByText('Apply change: 200g (330 kcal) → 100g (165 kcal)?'),
    ).toBeInTheDocument();

    // Cancel leaves original values untouched
    fireEvent.click(screen.getByRole('button', { name: 'Cancel edit Chicken Breast' }));
    expect(screen.getByText('200g · 330 kcal')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 1670 kcal')).toBeInTheDocument();

    // Re-open, enter 100g, review change, then confirm update
    fireEvent.click(screen.getByRole('button', { name: 'Edit Chicken Breast' }));
    fireEvent.change(screen.getByLabelText('Edit grams for Chicken Breast'), {
      target: { value: '100' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Review Change' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm update Chicken Breast' }));

    expect(screen.getByText('100g · 165 kcal')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 1835 kcal')).toBeInTheDocument();
    expect(repository.getDailyLog('2026-01-02').meals.lunch[0].grams).toBe(100);
  });

  it('displays household portion summary with Est. badge and edits household portion with Old -> New confirmation', () => {
    const todayLog = createEmptyDailyLog('2026-01-02');
    todayLog.meals.lunch.push(
      createLoggedFood({
        id: 'logged-rice',
        foodId: 'seed-rice',
        name: 'White Rice (Cooked)',
        grams: 158,
        nutrition: { calories: 205, protein: 4.3, carbs: 44.6, fat: 0.5 },
        portion: {
          quantity: 1,
          unitLabel: 'cup',
          gramsPerUnit: 158,
          isEstimated: true,
        },
      }),
    );

    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
      initialLogs: { '2026-01-02': todayLog },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    expect(screen.getByText('1 cup (~158g) · 205 kcal')).toBeInTheDocument();
    expect(screen.getByText('Est.')).toBeInTheDocument();

    // Open portion editor
    fireEvent.click(screen.getByRole('button', { name: 'Edit White Rice (Cooked)' }));
    const qtyInput = screen.getByLabelText('Edit portion quantity for White Rice (Cooked)');
    expect(qtyInput).toHaveValue(1);
    expect(screen.getByLabelText('Edit portion unit')).toHaveValue('cup');

    // Click 1.5 preset and review change -> shows Old -> New household portion confirmation
    fireEvent.click(screen.getByRole('button', { name: '1.5' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review Change' }));

    expect(
      screen.getByText(
        'Apply change: 1 cup (~158g) (205 kcal) → 1.5 cup (~237g) (308 kcal)?',
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm update White Rice (Cooked)' }));

    expect(screen.getByText('1.5 cup (~237g) · 308 kcal')).toBeInTheDocument();
    const updatedItem = repository.getDailyLog('2026-01-02').meals.lunch[0];
    expect(updatedItem.grams).toBe(237);
    expect(updatedItem.portion).toEqual({
      quantity: 1.5,
      unitLabel: 'cup',
      gramsPerUnit: 158,
      isEstimated: true,
    });
  });

  it('renders Daily Nutrient Spotlight empty state and updates dynamically when meals are logged', () => {
    const loggedDay = createEmptyDailyLog('2026-01-01');
    loggedDay.meals.lunch.push(
      createLoggedFood({
        id: 'logged-salmon',
        name: 'Grilled Salmon Bowl',
        grams: 200,
        nutrition: { calories: 540, protein: 50, carbs: 10, fat: 22 },
      }),
    );

    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
      initialLogs: { '2026-01-01': loggedDay },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <Dashboard onOpenMeasurer={vi.fn()} />
      </HealthProvider>,
    );

    const spotlight = screen.getByRole('region', { name: 'Daily Nutrient Spotlight' });
    expect(within(spotlight).getByText('Daily Nutrient Spotlight')).toBeInTheDocument();
    expect(
      within(spotlight).getByText('Log your first meal to unlock daily nutrition insights'),
    ).toBeInTheDocument();
    expect(within(spotlight).getByText('No meals logged yet')).toBeInTheDocument();

    // Navigate to the day with a logged meal -> spotlight updates with lowest-% macro focus & top source
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }));

    expect(within(spotlight).getByText('Primary Focus: Carbs')).toBeInTheDocument();
    expect(within(spotlight).getByText('190g remaining')).toBeInTheDocument();
    expect(within(spotlight).getByText('Daily Target - 5% (10g / 200g)')).toBeInTheDocument();
    expect(within(spotlight).getByText('Grilled Salmon Bowl')).toBeInTheDocument();
    expect(within(spotlight).getByText('540 kcal · 50g protein')).toBeInTheDocument();
  });
});
