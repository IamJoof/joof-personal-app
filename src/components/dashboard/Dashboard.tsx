import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  Pencil,
  Scale,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getTodayDateKey, parseLocalDateKey, shiftDateKey } from '../../domain/date';
import { computeDailySpotlight } from '../../domain/nutrition';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { MealType } from '../../types/health';
import { MealSection } from './MealSection';
import { MetricTile } from './MetricTile';
import { NutrientSpotlightCard } from './NutrientSpotlightCard';
import { QuickLogModal, type QuickLogKind } from './QuickLogModal';

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

function formatDateLabel(dateKey: string): string {
  if (dateKey === getTodayDateKey()) {
    return 'Today';
  }
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface DashboardProps {
  onOpenMeasurer: (meal: MealType) => void;
}

export function Dashboard({ onOpenMeasurer }: DashboardProps) {
  const {
    profile,
    selectedDate,
    earliestHistoryDate,
    dailyLog,
    setSelectedDate,
    addWater,
    setWater,
    setWeight,
    setExerciseCalories,
    updateMealItem,
    removeMealItem,
  } = useHealth();
  const summary = useDailySummary();
  const spotlight = useMemo(
    () =>
      computeDailySpotlight(
        dailyLog.meals,
        summary.consumed,
        summary.budget.targetCalories,
      ),
    [dailyLog.meals, summary.consumed, summary.budget.targetCalories],
  );
  const [activeModal, setActiveModal] = useState<QuickLogKind | null>(null);

  const isAtEarliestHistory = selectedDate <= earliestHistoryDate;

  const displayWeightKg = dailyLog.weightKg ?? profile.weightKg;

  const getModalInitialValue = (kind: QuickLogKind): number => {
    if (kind === 'water') return dailyLog.waterMl;
    if (kind === 'weight') return displayWeightKg;
    return summary.bonusDeficitCalories;
  };

  const handleModalSave = (kind: QuickLogKind, value: number) => {
    if (kind === 'water') {
      setWater(Math.round(value));
    } else if (kind === 'weight') {
      setWeight(value);
    } else {
      setExerciseCalories(Math.round(value));
    }
  };

  const calorieProgressPct =
    summary.budget.targetCalories > 0
      ? Math.min(
          100,
          Math.round((summary.consumed.calories / summary.budget.targetCalories) * 100),
        )
      : 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 mb-1.5">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>Welcome back, {profile.name}</span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1a1d1a]">
            Daily Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Track your daily nutrition, hydration, and activity
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-center gap-2 rounded-2xl border border-emerald-200/60 bg-white/90 px-2.5 py-2 shadow-[0_8px_24px_-8px_rgba(26,29,26,0.08)] backdrop-blur-sm">
          <button
            type="button"
            aria-label="Previous day"
            disabled={isAtEarliestHistory}
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2 min-w-[136px] justify-center px-1">
            <CalendarDays className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <div className="text-center">
              <p className="text-sm font-semibold text-[#1a1d1a]">
                {formatDateLabel(selectedDate)}
              </p>
              <p className="text-[11px] text-slate-400 tabular-nums">{selectedDate}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Next day"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <section aria-label="Daily metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricTile
          title="Calories"
          tone="peach"
          icon={<Flame className="w-4 h-4" />}
          value={`Remaining: ${summary.remainingCalories} kcal`}
          progressPct={calorieProgressPct}
          subtitle={
            <div className="space-y-2">
              <p className="tabular-nums font-medium text-slate-600">
                {summary.consumed.calories} / {summary.budget.targetCalories} kcal
              </p>
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80 tabular-nums">
                  P {summary.consumed.protein}g
                </span>
                <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200/80 tabular-nums">
                  C {summary.consumed.carbs}g
                </span>
                <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200/80 tabular-nums">
                  F {summary.consumed.fat}g
                </span>
              </div>
            </div>
          }
        />

        <MetricTile
          title="Water"
          tone="sky"
          icon={<Droplets className="w-4 h-4" />}
          value={`${dailyLog.waterMl} / ${profile.waterTargetMl} ml`}
          progressPct={summary.waterProgressPct}
          subtitle={`${summary.waterProgressPct}% of daily goal`}
          action={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Add 250ml water"
                onClick={() => addWater(250)}
                className="flex-1 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-sky-500/20 hover:from-sky-600 hover:to-cyan-600 active:scale-[0.98] transition-all motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                +250ml
              </button>
              <button
                type="button"
                aria-label="Edit water intake"
                onClick={() => setActiveModal('water')}
                className="rounded-xl bg-white/90 p-1.5 text-slate-600 ring-1 ring-sky-200/80 hover:bg-sky-50 hover:text-sky-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          }
        />

        <MetricTile
          title="Scale Weight"
          tone="lavender"
          icon={<Scale className="w-4 h-4" />}
          value={`${displayWeightKg} kg`}
          subtitle={
            <div className="flex flex-wrap items-center gap-1.5">
              <span>{dailyLog.weightKg !== undefined ? 'Logged for this day' : 'Profile baseline'}</span>
              <span className="inline-flex items-center rounded-full bg-violet-100/80 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                Update
              </span>
            </div>
          }
          onClick={() => setActiveModal('weight')}
        />

        <MetricTile
          title="Burned Exercise"
          tone="mint"
          icon={<Dumbbell className="w-4 h-4" />}
          value={`${summary.bonusDeficitCalories} kcal`}
          subtitle={
            <span className="inline-block rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
              Bonus deficit
            </span>
          }
          onClick={() => setActiveModal('exercise')}
        />
      </section>

      <NutrientSpotlightCard spotlight={spotlight} />

      <section aria-label="Meals" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Meal Log
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MEAL_ORDER.map((meal) => (
            <MealSection
              key={meal}
              meal={meal}
              items={dailyLog.meals[meal]}
              onAdd={onOpenMeasurer}
              onUpdate={updateMealItem}
              onRemove={removeMealItem}
            />
          ))}
        </div>
      </section>

      {activeModal && (
        <QuickLogModal
          kind={activeModal}
          initialValue={getModalInitialValue(activeModal)}
          selectedDate={selectedDate}
          onSave={(value) => handleModalSave(activeModal, value)}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
