import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';
import { DEFAULT_USER_PROFILE } from './repositories/healthRepository';
import { InMemoryHealthRepository } from './repositories/inMemoryHealthRepository';
import type { FoodSearchService } from './services/foodSearchService';
import type { FoodItem } from './types/food';

const CHICKEN_BREAST: FoodItem = {
  id: 'food-chicken',
  name: 'Chicken Breast',
  brand: 'Fresh Farm',
  source: 'usda',
  per100g: {
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
  },
};

describe('App end-to-end flow', () => {
  it('logs food via measurer, reflects totals across Dashboard and Analytics, and recalculates after Profile target update', async () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: {
        ...DEFAULT_USER_PROFILE,
        customTargetCalories: 2000,
      },
    });

    const searchService: FoodSearchService = {
      search: vi.fn().mockResolvedValue({
        items: [CHICKEN_BREAST],
        isOfflineFallback: false,
      }),
    };

    render(
      <App
        repository={repository}
        searchService={searchService}
        initialDateKey="2026-01-07"
        debounceMs={0}
      />,
    );

    // Initial dashboard remaining calories: 2000
    expect(screen.getByText('Remaining: 2000 kcal')).toBeInTheDocument();

    // Open measurer from Dashboard Lunch meal card
    const lunchHeading = screen.getByRole('heading', { name: 'Lunch' });
    const lunchSection = lunchHeading.closest('section')!;
    fireEvent.click(within(lunchSection).getByRole('button', { name: /Add/i }));

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Lunch' }));
    fireEvent.click(await within(dialog).findByRole('button', { name: /Chicken Breast/i }));
    fireEvent.change(within(dialog).getByLabelText('Portion unit'), { target: { value: 'g' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '100g' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add to Meal' }));

    // Dashboard updates immediately: 2000 - 165 = 1835 remaining, 165 / 2000 kcal
    expect(screen.getByText('Remaining: 1835 kcal')).toBeInTheDocument();
    expect(screen.getByText('165 / 2000 kcal')).toBeInTheDocument();

    // Switch to Analytics tab and verify consumed calories & macros appear
    fireEvent.click(screen.getByRole('button', { name: 'Analytics' }));
    expect(screen.getByText(/Weekly Calorie Intake/i)).toBeInTheDocument();
    expect(screen.getByText(/165 kcal/i)).toBeInTheDocument();
    expect(screen.getByText(/31g \/ 150g/i)).toBeInTheDocument();

    // Switch to Profile tab and update custom calorie target to 2500
    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));
    const customTargetInput = screen.getByLabelText(/Custom Daily Calorie Target/i);
    fireEvent.change(customTargetInput, { target: { value: '2500' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));
    expect(screen.getByText('Profile saved')).toBeInTheDocument();

    // Switch back to Dashboard and verify remaining calories recalculated cleanly: 2500 - 165 = 2335
    fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }));
    expect(screen.getByText('Remaining: 2335 kcal')).toBeInTheDocument();
    expect(screen.getByText('165 / 2500 kcal')).toBeInTheDocument();
  });
});
