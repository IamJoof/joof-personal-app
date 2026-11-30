import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_USER_PROFILE } from '../../repositories/healthRepository';
import { InMemoryHealthRepository } from '../../repositories/inMemoryHealthRepository';
import type { FoodSearchService } from '../../services/foodSearchService';
import { HealthProvider } from '../../state/HealthContext';
import type { FoodItem, FoodSearchResult } from '../../types/food';
import { FoodMeasurerModal } from './FoodMeasurerModal';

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
  servings: [
    { id: 'breast', label: 'breast', grams: 174, isEstimated: false },
    { id: 'cup', label: 'cup', grams: 140, isEstimated: false },
  ],
};

const OATMEAL_LOCAL: FoodItem = {
  id: 'seed-oats',
  name: 'Rolled Oats',
  source: 'seed',
  per100g: {
    calories: 380,
    protein: 13.2,
    carbs: 67.7,
    fat: 6.5,
  },
};

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('FoodMeasurerModal', () => {
  it('defaults to the first verified household serving and switches to grams for 150g preset', async () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
    });

    const searchService: FoodSearchService = {
      search: vi.fn().mockResolvedValue({
        items: [CHICKEN_BREAST],
        isOfflineFallback: false,
      }),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="lunch"
          onClose={vi.fn()}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    const foodButton = await screen.findByRole('button', { name: /Chicken Breast/i });
    fireEvent.click(foodButton);

    // Defaults to first verified serving: 1 breast (174g), no Estimated badge
    const unitSelect = screen.getByLabelText('Portion unit');
    expect(unitSelect).toHaveValue('breast');
    expect(screen.getByLabelText('Portion quantity')).toHaveValue('1');
    expect(screen.getByText(/≈ 174g/)).toBeInTheDocument();
    expect(screen.queryByText('Estimated')).not.toBeInTheDocument();

    // Switch unit to grams and click 150g preset
    fireEvent.change(unitSelect, { target: { value: 'g' } });
    fireEvent.click(screen.getByRole('button', { name: '150g' }));

    // 165 * 1.5 = 247.5 -> 248 kcal; protein 31 * 1.5 = 46.5g; carbs 0g; fat 3.6 * 1.5 = 5.4g
    expect(screen.getByText('248 kcal')).toBeInTheDocument();
    expect(screen.getByText('46.5g')).toBeInTheDocument();
    expect(screen.getByText('0g')).toBeInTheDocument();
    expect(screen.getByText('5.4g')).toBeInTheDocument();
    // Remaining after meal: 2000 - 248 = 1752 kcal
    expect(screen.getByText(/1752 kcal/)).toBeInTheDocument();
  });

  it('shows Estimated badge for foods without verified servings and logs household portion metadata', async () => {
    const repository = new InMemoryHealthRepository();
    const onClose = vi.fn();

    const searchService: FoodSearchService = {
      search: vi.fn().mockResolvedValue({
        items: [OATMEAL_LOCAL],
        isOfflineFallback: false,
      }),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="breakfast"
          onClose={onClose}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: /Rolled Oats/i }));

    // No verified servings -> defaults to estimated 'serving' (100g) with Estimated badge
    expect(screen.getByLabelText('Portion unit')).toHaveValue('est-serving');
    expect(screen.getByText('Estimated')).toBeInTheDocument();

    // Switch to 1.5 cups via preset
    fireEvent.change(screen.getByLabelText('Portion unit'), { target: { value: 'est-cup' } });
    fireEvent.click(screen.getByRole('button', { name: '1.5' }));
    expect(screen.getByText(/≈ 300g/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add to Meal' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    const logged = repository.getDailyLog('2026-01-02').meals.breakfast;
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatchObject({
      foodId: 'seed-oats',
      name: 'Rolled Oats',
      grams: 300,
      portion: {
        quantity: 1.5,
        unitLabel: 'cup',
        gramsPerUnit: 200,
        isEstimated: true,
      },
    });
  });

  it('disables Add to Meal for 0, negative, empty, or non-numeric quantity and prevents logging NaN', async () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, customTargetCalories: 2000 },
    });
    const onClose = vi.fn();

    const searchService: FoodSearchService = {
      search: vi.fn().mockResolvedValue({
        items: [CHICKEN_BREAST],
        isOfflineFallback: false,
      }),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="dinner"
          onClose={onClose}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    const addButton = screen.getByRole('button', { name: 'Add to Meal' });
    expect(addButton).toBeDisabled();

    fireEvent.click(await screen.findByRole('button', { name: /Chicken Breast/i }));
    expect(addButton).toBeEnabled();

    const quantityInput = screen.getByLabelText('Portion quantity');

    for (const invalidValue of ['0', '-20', '', 'abc']) {
      fireEvent.change(quantityInput, { target: { value: invalidValue } });
      expect(addButton).toBeDisabled();
      fireEvent.click(addButton);
    }

    expect(onClose).not.toHaveBeenCalled();
    expect(repository.getDailyLog('2026-01-02').meals.dinner).toHaveLength(0);
  });

  it('aborts the previous in-flight search AbortSignal when query changes and ignores stale responses', async () => {
    const repository = new InMemoryHealthRepository();

    const firstRequest = createDeferred<FoodSearchResult>();
    const secondRequest = createDeferred<FoodSearchResult>();
    const capturedSignals: Array<AbortSignal | undefined> = [];

    const searchService: FoodSearchService = {
      search: vi.fn((query: string, _customFoods: FoodItem[], signal?: AbortSignal) => {
        capturedSignals.push(signal);
        if (query === 'chick') {
          return firstRequest.promise;
        }
        if (query === 'oats') {
          return secondRequest.promise;
        }
        return Promise.resolve({ items: [], isOfflineFallback: false });
      }),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="breakfast"
          onClose={vi.fn()}
          searchService={searchService}
          debounceMs={10}
        />
      </HealthProvider>,
    );

    const searchInput = screen.getByLabelText('Search foods');

    fireEvent.change(searchInput, { target: { value: 'chick' } });
    await waitFor(() => {
      expect(searchService.search).toHaveBeenCalledWith(
        'chick',
        expect.any(Array),
        expect.any(AbortSignal),
      );
    });

    const firstSignal = capturedSignals[capturedSignals.length - 1];
    expect(firstSignal?.aborted).toBe(false);

    fireEvent.change(searchInput, { target: { value: 'oats' } });
    expect(firstSignal?.aborted).toBe(true);

    await waitFor(() => {
      expect(searchService.search).toHaveBeenCalledWith(
        'oats',
        expect.any(Array),
        expect.any(AbortSignal),
      );
    });

    await act(async () => {
      secondRequest.resolve({ items: [OATMEAL_LOCAL], isOfflineFallback: false });
    });

    expect(await screen.findByText('Rolled Oats')).toBeInTheDocument();

    // Resolve stale first request AFTER newer results are displayed
    await act(async () => {
      firstRequest.resolve({ items: [CHICKEN_BREAST], isOfflineFallback: false });
    });

    expect(screen.getByText('Rolled Oats')).toBeInTheDocument();
    expect(screen.queryByText('Chicken Breast')).not.toBeInTheDocument();
  });

  it('displays Offline / Local results badge on fallback and still allows selecting and logging a local food', async () => {
    const repository = new InMemoryHealthRepository();
    const onClose = vi.fn();

    const searchService: FoodSearchService = {
      search: vi.fn().mockResolvedValue({
        items: [OATMEAL_LOCAL],
        isOfflineFallback: true,
      }),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-02">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="breakfast"
          onClose={onClose}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    expect(await screen.findByText('Offline / Local results')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Rolled Oats/i }));
    fireEvent.change(screen.getByLabelText('Portion unit'), { target: { value: 'g' } });
    fireEvent.click(screen.getByRole('button', { name: '100g' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add to Meal' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    const loggedBreakfast = repository.getDailyLog('2026-01-02').meals.breakfast;
    expect(loggedBreakfast).toHaveLength(1);
    expect(loggedBreakfast[0]).toMatchObject({
      foodId: 'seed-oats',
      name: 'Rolled Oats',
      grams: 100,
      portion: {
        quantity: 100,
        unitLabel: 'g',
        gramsPerUnit: 1,
        isEstimated: false,
      },
      nutrition: {
        calories: 380,
        protein: 13.2,
        carbs: 67.7,
        fat: 6.5,
      },
    });
  });

  it('creates a scale-free custom food per household unit, selects it immediately, and logs 1 plate', async () => {
    const repository = new InMemoryHealthRepository();
    const onClose = vi.fn();

    const searchService: FoodSearchService = {
      search: vi.fn((_query: string, customFoods: FoodItem[]) =>
        Promise.resolve({
          items: customFoods,
          isOfflineFallback: false,
        }),
      ),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-05">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="lunch"
          onClose={onClose}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    // Switch meal pill to dinner
    fireEvent.click(screen.getByRole('button', { name: 'Dinner' }));

    // Open inline custom food form
    fireEvent.click(screen.getByRole('button', { name: /Add Custom Food/i }));

    const form = screen.getByRole('form', { name: /Add custom food/i });
    fireEvent.change(within(form).getByLabelText(/Food name/i), {
      target: { value: 'Chicken Adobo' },
    });
    fireEvent.change(within(form).getByLabelText('Custom food unit'), {
      target: { value: 'plate' },
    });
    fireEvent.change(within(form).getByLabelText('Grams per serving'), {
      target: { value: '250' },
    });
    fireEvent.change(within(form).getByLabelText(/Calories/i), {
      target: { value: '450' },
    });
    fireEvent.change(within(form).getByLabelText(/Protein/i), {
      target: { value: '35' },
    });
    fireEvent.change(within(form).getByLabelText(/Carbs/i), {
      target: { value: '20' },
    });
    fireEvent.change(within(form).getByLabelText(/Fat/i), {
      target: { value: '25' },
    });

    fireEvent.click(within(form).getByRole('button', { name: /Save Custom Food/i }));

    // Custom food is persisted with normalized per100g and verified serving
    const savedCustomFoods = repository.getCustomFoods();
    expect(savedCustomFoods).toHaveLength(1);
    expect(savedCustomFoods[0]).toMatchObject({
      name: 'Chicken Adobo',
      source: 'custom',
      per100g: { calories: 180, protein: 14, carbs: 8, fat: 10 },
      servings: [{ id: 'custom-serving', label: 'plate', grams: 250, isEstimated: false }],
    });

    // Immediately selected at 1 plate (250g) -> log without touching a scale
    expect(screen.getByLabelText('Portion unit')).toHaveValue('custom-serving');
    expect(screen.getByLabelText('Portion quantity')).toHaveValue('1');
    fireEvent.click(screen.getByRole('button', { name: 'Add to Meal' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    const dinner = repository.getDailyLog('2026-01-05').meals.dinner;
    expect(dinner).toHaveLength(1);
    expect(dinner[0]).toMatchObject({
      foodId: savedCustomFoods[0].id,
      name: 'Chicken Adobo',
      grams: 250,
      portion: {
        quantity: 1,
        unitLabel: 'plate',
        gramsPerUnit: 250,
        isEstimated: false,
      },
      nutrition: {
        calories: 450,
        protein: 35,
        carbs: 20,
        fat: 25,
      },
    });
  });

  it('caps search input maxLength to 80 and does not re-trigger search when adding a custom food', async () => {
    const repository = new InMemoryHealthRepository();
    const searchService: FoodSearchService = {
      search: vi.fn().mockResolvedValue({
        items: [CHICKEN_BREAST],
        isOfflineFallback: false,
      }),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-05">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="lunch"
          onClose={vi.fn()}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    const searchInput = screen.getByLabelText('Search foods');
    expect(searchInput).toHaveAttribute('maxLength', '80');

    await screen.findByRole('button', { name: /Chicken Breast/i });
    expect(searchService.search).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Add Custom Food/i }));
    const form = screen.getByRole('form', { name: /Add custom food/i });
    fireEvent.change(within(form).getByLabelText(/Food name/i), {
      target: { value: 'Overnight Oats' },
    });
    fireEvent.change(within(form).getByLabelText(/Calories/i), { target: { value: '350' } });
    fireEvent.change(within(form).getByLabelText(/Protein/i), { target: { value: '14' } });
    fireEvent.change(within(form).getByLabelText(/Carbs/i), { target: { value: '55' } });
    fireEvent.change(within(form).getByLabelText(/Fat/i), { target: { value: '7' } });
    fireEvent.click(within(form).getByRole('button', { name: /Save Custom Food/i }));

    expect(await screen.findByRole('button', { name: /Overnight Oats/i })).toBeInTheDocument();
    // Wait a tick to ensure no debounced search fires after customFoods state updates
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(searchService.search).toHaveBeenCalledTimes(1);
  });

  it('shows polished search loader status, 3 shimmer skeleton rows while loading, and empty-state portion prompt until a food is selected', async () => {
    const repository = new InMemoryHealthRepository();
    const pendingSearch = createDeferred<FoodSearchResult>();

    const searchService: FoodSearchService = {
      search: vi.fn().mockReturnValue(pendingSearch.promise),
    };

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-05">
        <FoodMeasurerModal
          isOpen={true}
          initialMeal="lunch"
          onClose={vi.fn()}
          searchService={searchService}
          debounceMs={0}
        />
      </HealthProvider>,
    );

    // While loading: inline spinner, status text, and 3 shimmer skeleton rows
    expect(screen.getByLabelText('Searching foods')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Searching nutrition databases\.\.\./i);
    expect(screen.getAllByTestId('food-search-skeleton')).toHaveLength(3);

    // Calm empty-state prompt before selecting a food
    expect(
      screen.getByText(/Select a food on the left to measure portions & macros/i),
    ).toBeInTheDocument();

    // Resolve search and select a food
    await act(async () => {
      pendingSearch.resolve({ items: [CHICKEN_BREAST], isOfflineFallback: false });
    });

    expect(await screen.findByRole('button', { name: /Chicken Breast/i })).toBeInTheDocument();
    expect(screen.queryAllByTestId('food-search-skeleton')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /Chicken Breast/i }));
    expect(
      screen.queryByText(/Select a food on the left to measure portions & macros/i),
    ).not.toBeInTheDocument();
  });
});
