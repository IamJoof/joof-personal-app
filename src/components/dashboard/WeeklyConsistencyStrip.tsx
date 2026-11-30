import { Check } from 'lucide-react';
import { parseLocalDateKey } from '../../domain/date';
import { sumDailyNutrition } from '../../domain/nutrition';
import type { DailyLog } from '../../types/health';

interface WeeklyConsistencyStripProps {
  recentLogs: DailyLog[];
  selectedDate: string;
  earliestHistoryDate: string;
  targetCalories: number;
  onSelectDate: (dateKey: string) => void;
}

type DayStatus = 'empty' | 'logged' | 'goal';

function hasMealEntries(log: DailyLog): boolean {
  return (
    log.meals.breakfast.length > 0 ||
    log.meals.lunch.length > 0 ||
    log.meals.dinner.length > 0 ||
    log.meals.snacks.length > 0
  );
}

function getDayStatus(log: DailyLog, targetCalories: number): DayStatus {
  if (!hasMealEntries(log)) {
    return 'empty';
  }

  if (targetCalories > 0) {
    const { calories } = sumDailyNutrition(log.meals);
    if (calories >= targetCalories * 0.85 && calories <= targetCalories * 1.15) {
      return 'goal';
    }
  }

  return 'logged';
}

function getStatusText(status: DayStatus): string {
  if (status === 'goal') {
    return 'On-target meals logged';
  }
  if (status === 'logged') {
    return 'Meals logged';
  }
  return 'No meals logged';
}

export function WeeklyConsistencyStrip({
  recentLogs,
  selectedDate,
  earliestHistoryDate,
  targetCalories,
  onSelectDate,
}: WeeklyConsistencyStripProps) {
  const days = recentLogs.map((log) => {
    const date = parseLocalDateKey(log.dateKey);
    const weekdayShort = date.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = date.getDate();
    const status = getDayStatus(log, targetCalories);
    const isSelected = log.dateKey === selectedDate;
    const isDisabled = log.dateKey < earliestHistoryDate;

    return {
      dateKey: log.dateKey,
      weekdayShort,
      dayNum,
      status,
      statusText: getStatusText(status),
      isSelected,
      isDisabled,
    };
  });

  const loggedCount = days.filter((day) => day.status !== 'empty').length;

  return (
    <section
      aria-label="Weekly consistency"
      className="rounded-3xl border border-emerald-200/60 bg-white/85 p-3.5 sm:p-4 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.06)] backdrop-blur-sm dark:border-emerald-500/20 dark:bg-[#16221d]/90 dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94a89e]">
          This Week
        </h2>
        <span className="text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-300">
          {loggedCount}/7 days logged
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {days.map((day) => (
          <button
            key={day.dateKey}
            type="button"
            disabled={day.isDisabled}
            aria-current={day.isSelected ? 'date' : undefined}
            aria-label={`${day.weekdayShort} ${day.dayNum}, ${day.statusText}`}
            onClick={() => onSelectDate(day.dateKey)}
            className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-center transition-all motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed ${
              day.isSelected
                ? 'border-emerald-400 bg-emerald-50/90 text-emerald-950 shadow-xs shadow-emerald-900/5 dark:border-emerald-400/60 dark:bg-emerald-500/15 dark:text-[#eef5f0]'
                : 'border-slate-200/70 bg-white/70 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/40 dark:border-white/10 dark:bg-[#1c2b25]/80 dark:text-[#c7d6ce] dark:hover:border-emerald-500/35 dark:hover:bg-emerald-500/10'
            }`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#94a89e]">
              {day.weekdayShort}
            </span>
            <span className="font-display text-sm font-bold leading-none tabular-nums">
              {day.dayNum}
            </span>
            <span className="flex h-4 items-center justify-center" aria-hidden="true">
              {day.status === 'goal' ? (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              ) : day.status === 'logged' ? (
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-slate-200 dark:bg-[#2c3f37]" />
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
