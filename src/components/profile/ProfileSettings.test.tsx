import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_USER_PROFILE } from '../../repositories/healthRepository';
import { InMemoryHealthRepository } from '../../repositories/inMemoryHealthRepository';
import { HealthProvider } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import { ProfileSettings } from './ProfileSettings';

function SummaryObserver() {
  const summary = useDailySummary();
  return (
    <div data-testid="summary-target">
      Target: {summary.budget.targetCalories} kcal
    </div>
  );
}

describe('ProfileSettings', () => {
  it('rejects invalid biometrics (age <= 0, heightCm <= 0, weightKg <= 0) with an error and does not mutate profile', () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, age: 28, heightCm: 170, weightKg: 70 },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-07">
        <ProfileSettings />
      </HealthProvider>,
    );

    const ageInput = screen.getByLabelText(/^Age$/i);
    const heightInput = screen.getByLabelText(/Height \(cm\)/i);
    const weightInput = screen.getByLabelText(/Weight \(kg\)/i);
    const saveButton = screen.getByRole('button', { name: /Save Profile/i });

    // Invalid age <= 0
    fireEvent.change(ageInput, { target: { value: '0' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().age).toBe(28);

    // Restore age, invalid height <= 0
    fireEvent.change(ageInput, { target: { value: '28' } });
    fireEvent.change(heightInput, { target: { value: '-10' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().heightCm).toBe(170);

    // Restore height, invalid weight <= 0
    fireEvent.change(heightInput, { target: { value: '170' } });
    fireEvent.change(weightInput, { target: { value: '0' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().weightKg).toBe(70);
  });

  it('updates useDailySummary immediately and shows Profile saved when saving a new custom calorie target', () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-07">
        <ProfileSettings />
        <SummaryObserver />
      </HealthProvider>,
    );

    const customTargetInput = screen.getByLabelText(/Custom Daily Calorie Target/i);
    fireEvent.change(customTargetInput, { target: { value: '2350' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));

    expect(screen.getByText('Profile saved')).toBeInTheDocument();
    expect(screen.getByTestId('summary-target')).toHaveTextContent('Target: 2350 kcal');
    expect(repository.getProfile().customTargetCalories).toBe(2350);
  });

  it('rejects extreme numeric inputs exceeding upper bounds (e.g. 1e308) with a validation error', () => {
    const repository = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, age: 28, heightCm: 170, weightKg: 70 },
    });

    render(
      <HealthProvider repository={repository} initialDateKey="2026-01-07">
        <ProfileSettings />
      </HealthProvider>,
    );

    const ageInput = screen.getByLabelText(/^Age$/i);
    const heightInput = screen.getByLabelText(/Height \(cm\)/i);
    const weightInput = screen.getByLabelText(/Weight \(kg\)/i);
    const waterInput = screen.getByLabelText(/Daily Water Target/i);
    const customTargetInput = screen.getByLabelText(/Custom Daily Calorie Target/i);
    const saveButton = screen.getByRole('button', { name: /Save Profile/i });

    fireEvent.change(ageInput, { target: { value: '1e308' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().age).toBe(28);

    fireEvent.change(ageInput, { target: { value: '28' } });
    fireEvent.change(heightInput, { target: { value: '301' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().heightCm).toBe(170);

    fireEvent.change(heightInput, { target: { value: '170' } });
    fireEvent.change(weightInput, { target: { value: '501' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().weightKg).toBe(70);

    fireEvent.change(weightInput, { target: { value: '70' } });
    fireEvent.change(waterInput, { target: { value: '50001' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().waterTargetMl).toBe(DEFAULT_USER_PROFILE.waterTargetMl);

    fireEvent.change(waterInput, { target: { value: '2000' } });
    fireEvent.change(customTargetInput, { target: { value: '20001' } });
    fireEvent.click(saveButton);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(repository.getProfile().customTargetCalories).toBeUndefined();
  });
});
