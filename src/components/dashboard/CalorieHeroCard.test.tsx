import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalorieHeroCard } from './CalorieHeroCard';

describe('CalorieHeroCard', () => {
  it('renders nominal calorie ring, remaining readout, and 30/40/30 macro targets', () => {
    render(
      <CalorieHeroCard
        consumed={{ calories: 500, protein: 40, carbs: 50, fat: 15 }}
        targetCalories={2000}
        remainingCalories={1500}
      />,
    );

    expect(screen.getByText('Calories')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 1500 kcal')).toBeInTheDocument();
    expect(screen.getByText('500 / 2000 kcal')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument();
    expect(screen.getByText('25% of daily target')).toBeInTheDocument();

    expect(screen.getByText('P 40g')).toBeInTheDocument();
    expect(screen.getByText('/ 150g')).toBeInTheDocument();
    expect(screen.getByText('C 50g')).toBeInTheDocument();
    expect(screen.getByText('/ 200g')).toBeInTheDocument();
    expect(screen.getByText('F 15g')).toBeInTheDocument();
    expect(screen.getByText('/ 67g')).toBeInTheDocument();

    const progressBars = screen.getAllByRole('progressbar');
    expect(progressBars).toHaveLength(3);
    expect(progressBars[0]).toHaveAttribute('aria-valuenow', '27');
    expect(progressBars[1]).toHaveAttribute('aria-valuenow', '25');
    expect(progressBars[2]).toHaveAttribute('aria-valuenow', '22');
  });

  it('handles targetCalories === 0 safely without NaN or Infinity', () => {
    const { container } = render(
      <CalorieHeroCard
        consumed={{ calories: 0, protein: 0, carbs: 0, fat: 0 }}
        targetCalories={0}
        remainingCalories={0}
      />,
    );

    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText('Remaining: 0 kcal')).toBeInTheDocument();
    expect(screen.getByText('0 / 0 kcal')).toBeInTheDocument();

    const progressCircle = container.querySelector('circle[stroke-dashoffset]');
    expect(progressCircle).not.toBeNull();
    const dashOffset = Number(progressCircle?.getAttribute('stroke-dashoffset'));
    expect(Number.isFinite(dashOffset)).toBe(true);
    expect(dashOffset).toBeGreaterThan(0);

    const progressBars = screen.getAllByRole('progressbar');
    for (const bar of progressBars) {
      expect(bar).toHaveAttribute('aria-valuenow', '0');
      const fill = bar.firstElementChild as HTMLElement | null;
      expect(fill?.style.width).toBe('0%');
    }
  });

  it('clamps ring stroke-dashoffset to 0 and shows over-budget indicator when exceeding target', () => {
    const { container } = render(
      <CalorieHeroCard
        consumed={{ calories: 2500, protein: 120, carbs: 210, fat: 80 }}
        targetCalories={2000}
        remainingCalories={0}
      />,
    );

    expect(screen.getByText('Remaining: 0 kcal')).toBeInTheDocument();
    expect(screen.getByText('2500 / 2000 kcal')).toBeInTheDocument();
    expect(screen.getByText('125%')).toBeInTheDocument();
    expect(screen.getByText('+500 kcal over')).toBeInTheDocument();

    const progressCircle = container.querySelector('circle[stroke-dashoffset]');
    expect(progressCircle).not.toBeNull();
    expect(Number(progressCircle?.getAttribute('stroke-dashoffset'))).toBe(0);
  });

  it('clamps single macro bar width to 100% when intake exceeds target', () => {
    render(
      <CalorieHeroCard
        consumed={{ calories: 1600, protein: 200, carbs: 100, fat: 30 }}
        targetCalories={2000}
        remainingCalories={400}
      />,
    );

    const proteinBar = screen.getByRole('progressbar', { name: /protein/i });
    expect(proteinBar).toHaveAttribute('aria-valuenow', '100');
    const fill = proteinBar.firstElementChild as HTMLElement | null;
    expect(fill?.style.width).toBe('100%');
  });
});
