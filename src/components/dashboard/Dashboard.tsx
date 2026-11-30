import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Pencil,
  Scale,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getTodayDateKey, parseLocalDateKey, shiftDateKey } from '../../domain/date';
import { computeDailySpotlight } from '../../domain/nutrition';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { MealType } from '../../types/health';
import { CalorieHeroCard } from './CalorieHeroCard';
import { CelebrationToast, type CelebrationKind } from './CelebrationToast';
import { HydrationCups } from './HydrationCups';
import { MealSection } from './MealSection';
import { MetricTile } from './MetricTile';
import { NutrientSpotlightCard } from './NutrientSpotlightCard';
import { QuickLogModal, type QuickLogKind } from './QuickLogModal';
import { WeeklyConsistencyStrip } from './WeeklyConsistencyStrip';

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
    recentLogs,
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
  const [celebration, setCelebration] = useState<{
    id: number;
    kind: CelebrationKind;
    title: string;
    description: string;
  } | null>(null);
  const celebrationIdRef = useRef(0);
  const handleDismissCelebration = useCallback(() => setCelebration(null), []);

  const isWaterGoalMet = summary.waterProgressPct >= 100;
  const isAllMacrosMet =
    spotlight.hasEntries &&
    spotlight.focusMacro.targetGrams > 0 &&
    spotlight.focusMacro.remainingGrams === 0;

  const prevGoalStateRef = useRef({
    dateKey: selectedDate,
    waterGoalMet: isWaterGoalMet,
    allMacrosMet: isAllMacrosMet,
  });

  useEffect(() => {
    const prev = prevGoalStateRef.current;
    if (prev.dateKey !== selectedDate) {
      prevGoalStateRef.current = {
        dateKey: selectedDate,
        waterGoalMet: isWaterGoalMet,
        allMacrosMet: isAllMacrosMet,
      };
      setCelebration(null);
      return;
    }

    const crossedWater = !prev.waterGoalMet && isWaterGoalMet;
    const crossedMacros = !prev.allMacrosMet && isAllMacrosMet;

    prevGoalStateRef.current = {
      dateKey: selectedDate,
      waterGoalMet: isWaterGoalMet,
      allMacrosMet: isAllMacrosMet,
    };

    if (crossedMacros) {
      celebrationIdRef.current += 1;
      setCelebration({
        id: celebrationIdRef.current,
        kind: 'macros',
        title: 'All daily macro targets met!',
        description: 'Balanced protein, carbs, and fat for the day.',
      });
    } else if (crossedWater) {
      celebrationIdRef.current += 1;
      setCelebration({
        id: celebrationIdRef.current,
        kind: 'water',
        title: 'Hydration goal reached!',
        description: `You hit ${profile.waterTargetMl} ml of water today.`,
      });
    }
  }, [selectedDate, isWaterGoalMet, isAllMacrosMet, profile.waterTargetMl]);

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

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 mb-1.5 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Sparkles className="w-3 h-3" aria-hidden="true" />
            <span>Welcome back, {profile.name}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#1a1d1a] dark:text-[#eef5f0]">
            Daily Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94a89e]">
            Track your daily nutrition, hydration, and activity
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-center gap-2 rounded-2xl border border-emerald-200/60 bg-white/90 px-2.5 py-2 shadow-[0_8px_24px_-8px_rgba(26,29,26,0.08)] backdrop-blur-sm dark:border-emerald-500/20 dark:bg-[#16221d]/90 dark:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45)]">
          <button
            type="button"
            aria-label="Previous day"
            disabled={isAtEarliestHistory}
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed dark:text-[#94a89e] dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2 min-w-[136px] justify-center px-1">
            <CalendarDays className="w-4 h-4 text-emerald-600 shrink-0 dark:text-emerald-400" aria-hidden="true" />
            <div className="text-center">
              <p className="text-sm font-semibold text-[#1a1d1a] dark:text-[#eef5f0]">
                {formatDateLabel(selectedDate)}
              </p>
              <p className="text-[11px] text-slate-400 tabular-nums dark:text-[#7c9287]">{selectedDate}</p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Next day"
            onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:text-[#94a89e] dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <WeeklyConsistencyStrip
        recentLogs={recentLogs}
        selectedDate={selectedDate}
        earliestHistoryDate={earliestHistoryDate}
        targetCalories={summary.budget.targetCalories}
        onSelectDate={setSelectedDate}
      />

      <section aria-label="Daily metrics" className="space-y-3 sm:space-y-4">
        <CalorieHeroCard
          consumed={summary.consumed}
          targetCalories={summary.budget.targetCalories}
          remainingCalories={summary.remainingCalories}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <MetricTile
            title="Water"
            tone="sky"
            icon={<Droplets className="w-4 h-4" />}
            value={`${dailyLog.waterMl} / ${profile.waterTargetMl} ml`}
            progressPct={summary.waterProgressPct}
            className={
              isWaterGoalMet
                ? 'ring-2 ring-sky-300/70 shadow-[0_10px_30px_-8px_rgba(14,165,233,0.22)] dark:ring-sky-400/40'
                : undefined
            }
            subtitle={
              <div className="flex flex-wrap items-center gap-1.5">
                <span>{summary.waterProgressPct}% of daily goal</span>
                {isWaterGoalMet && (
                  <span className="inline-flex items-center rounded-full bg-sky-100/90 px-2 py-0.5 text-[10px] font-semibold text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-500/20 dark:text-sky-200 dark:ring-sky-400/30">
                    Goal met!
                  </span>
                )}
              </div>
            }
            action={
              <div className="space-y-2.5">
                <HydrationCups
                  waterMl={dailyLog.waterMl}
                  waterTargetMl={profile.waterTargetMl}
                  onSetWater={setWater}
                />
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
                    className="rounded-xl bg-white/90 p-1.5 text-slate-600 ring-1 ring-sky-200/80 hover:bg-sky-50 hover:text-sky-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-[#1c2b25] dark:text-[#94a89e] dark:ring-sky-400/25 dark:hover:bg-sky-500/15 dark:hover:text-sky-300"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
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
                <span className="inline-flex items-center rounded-full bg-violet-100/80 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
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
              <span className="inline-block rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/25">
                Bonus deficit
              </span>
            }
            onClick={() => setActiveModal('exercise')}
          />
        </div>
      </section>

      <NutrientSpotlightCard spotlight={spotlight} />

      <section aria-label="Meals" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94a89e]">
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

      {celebration && (
        <CelebrationToast
          key={celebration.id}
          kind={celebration.kind}
          title={celebration.title}
          description={celebration.description}
          onDismiss={handleDismissCelebration}
        />
      )}
    </div>
  );
}
