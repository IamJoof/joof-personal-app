import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  Pencil,
  Scale,
} from 'lucide-react';
import { useState } from 'react';
import { getTodayDateKey, parseLocalDateKey, shiftDateKey } from '../../domain/date';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { MealType } from '../../types/health';
import { MealSection } from './MealSection';
import { MetricTile } from './MetricTile';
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
    dailyLog,
    setSelectedDate,
    addWater,
    setWater,
    setWeight,
    setExerciseCalories,
    removeMealItem,
  } = useHealth();
  const summary = useDailySummary();
  const [activeModal, setActiveModal] = useState<QuickLogKind | null>(null);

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
    <div className="space-y-5">
      <header className="flex items-center justify-between rounded-3xl border border-slate-200/70 bg-white px-3 py-2.5 shadow-sm">
        <button
          type="button"
          aria-label="Previous day"
          onClick={() => setSelectedDate(shiftDateKey(selectedDate, -1))}
          className="rounded-2xl p-2 text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="text-center">
          <p className="text-sm font-semibold text-slate-900">
            {formatDateLabel(selectedDate)}
          </p>
          <p className="text-[11px] text-slate-400">{selectedDate}</p>
        </div>

        <button
          type="button"
          aria-label="Next day"
          onClick={() => setSelectedDate(shiftDateKey(selectedDate, 1))}
          className="rounded-2xl p-2 text-slate-600 hover:bg-slate-100 transition-colors"
        >
          <ChevronRight className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <section aria-label="Daily metrics" className="grid grid-cols-2 gap-3">
        <MetricTile
          title="Calories"
          tone="peach"
          icon={<Flame className="w-4 h-4" />}
          value={`Remaining: ${summary.remainingCalories} kcal`}
          subtitle={
            <div className="space-y-1.5">
              <p>
                {summary.consumed.calories} / {summary.budget.targetCalories} kcal
              </p>
              <div className="flex flex-wrap gap-1">
                <span className="rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  P {summary.consumed.protein}g
                </span>
                <span className="rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                  C {summary.consumed.carbs}g
                </span>
                <span className="rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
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
          subtitle={`${summary.waterProgressPct}% of daily goal`}
          action={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Add 250ml water"
                onClick={() => addWater(250)}
                className="flex-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm hover:bg-white transition-colors"
              >
                +250ml
              </button>
              <button
                type="button"
                aria-label="Edit water intake"
                onClick={() => setActiveModal('water')}
                className="rounded-full bg-white/70 p-1.5 text-slate-600 hover:bg-white transition-colors"
              >
                <Pencil className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          }
        />

        <MetricTile
          title="Scale Weight"
          tone="lavender"
          icon={<Scale className="w-4 h-4" />}
          value={`${displayWeightKg} kg`}
          subtitle={dailyLog.weightKg !== undefined ? 'Logged for this day' : 'Profile baseline'}
          onClick={() => setActiveModal('weight')}
        />

        <MetricTile
          title="Burned Exercise"
          tone="mint"
          icon={<Dumbbell className="w-4 h-4" />}
          value={`${summary.bonusDeficitCalories} kcal`}
          subtitle={
            <span className="inline-block rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
              Bonus deficit
            </span>
          }
          onClick={() => setActiveModal('exercise')}
        />
      </section>

      <section aria-label="Meals" className="space-y-3">
        {MEAL_ORDER.map((meal) => (
          <MealSection
            key={meal}
            meal={meal}
            items={dailyLog.meals[meal]}
            onAdd={onOpenMeasurer}
            onRemove={removeMealItem}
          />
        ))}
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
