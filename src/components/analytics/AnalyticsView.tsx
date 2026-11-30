import { useState } from 'react';
import { Activity, Scale } from 'lucide-react';
import {
  getWeekDateKeys,
  HISTORY_RETENTION_DAYS,
  parseLocalDateKey,
  shiftDateKey,
} from '../../domain/date';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { BmiCategory } from '../../types/health';
import { IntakeChart, type WeekOption } from './IntakeChart';
import { MacroRings } from './MacroRings';
import { WeightTrendChart } from './WeightTrendChart';

function formatWeekOptionLabel(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  const day = date.getDate();
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const year = date.getFullYear();
  return `${day} - ${month} - ${year}`;
}

function buildWeekOptions(todayDateKey: string, earliestHistoryDate: string): WeekOption[] {
  const options: WeekOption[] = [];
  let currentMonday = getWeekDateKeys(todayDateKey)[0];

  while (currentMonday >= earliestHistoryDate) {
    options.push({
      value: currentMonday,
      label: formatWeekOptionLabel(currentMonday),
    });
    currentMonday = shiftDateKey(currentMonday, -7);
  }

  return options.reverse();
}

const BMI_CATEGORY_STYLES: Record<BmiCategory, { label: string; badgeClass: string }> = {
  underweight: {
    label: 'Underweight',
    badgeClass:
      'border border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300',
  },
  normal: {
    label: 'Normal',
    badgeClass:
      'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  overweight: {
    label: 'Overweight',
    badgeClass:
      'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
  },
  obese: {
    label: 'Obese',
    badgeClass:
      'border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300',
  },
};

export function AnalyticsView() {
  const {
    recentLogs,
    historyLogs,
    dailyLog,
    profile,
    selectedDate,
    earliestHistoryDate,
    setSelectedDate,
  } = useHealth();
  const { bmi, budget, consumed, bonusDeficitCalories } = useDailySummary();
  const [activeChart, setActiveChart] = useState<'calories' | 'weight'>('calories');

  const effectiveWeightKg = dailyLog.weightKg ?? profile.weightKg;
  const categoryMeta = BMI_CATEGORY_STYLES[bmi.category];

  const todayDateKey = shiftDateKey(earliestHistoryDate, HISTORY_RETENTION_DAYS - 1);
  const weekOptions = buildWeekOptions(todayDateKey, earliestHistoryDate);
  const activeWeekMonday = getWeekDateKeys(selectedDate)[0];
  const selectedWeekValue = weekOptions.some((opt) => opt.value === activeWeekMonday)
    ? activeWeekMonday
    : weekOptions[weekOptions.length - 1]?.value;

  const bmiMarkerPct = Math.max(
    4,
    Math.min(96, ((bmi.value - 15) / (35 - 15)) * 100),
  );

  const chartToggle = (
    <div
      role="group"
      aria-label="Analytics chart view"
      className="inline-flex rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-1 dark:border-emerald-500/25 dark:bg-[#1c2b25]"
    >
      <button
        type="button"
        aria-pressed={activeChart === 'calories'}
        onClick={() => setActiveChart('calories')}
        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none ${
          activeChart === 'calories'
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900 dark:text-[#94a89e] dark:hover:text-[#eef5f0]'
        }`}
      >
        Calories
      </button>
      <button
        type="button"
        aria-pressed={activeChart === 'weight'}
        onClick={() => setActiveChart('weight')}
        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none ${
          activeChart === 'weight'
            ? 'bg-violet-600 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900 dark:text-[#94a89e] dark:hover:text-[#eef5f0]'
        }`}
      >
        Weight Trend
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="px-1">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1a1d1a] dark:text-[#eef5f0]">
          Analytics
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-[#94a89e]">
          Weekly trends (Mon–Sun), 30-day history, macro completion &amp; health trajectory
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {activeChart === 'calories' ? (
            <IntakeChart
              logs={recentLogs}
              targetCalories={budget.targetCalories}
              weekOptions={weekOptions}
              selectedWeekValue={selectedWeekValue}
              onSelectWeek={(weekDateKey) => setSelectedDate(weekDateKey)}
              headerToggle={chartToggle}
            />
          ) : (
            <WeightTrendChart
              logs={historyLogs}
              healthyMinKg={bmi.healthyMinKg}
              healthyMaxKg={bmi.healthyMaxKg}
              headerToggle={chartToggle}
            />
          )}
        </div>

        <div className="space-y-5 lg:col-span-5">
          <MacroRings consumed={consumed} targetCalories={budget.targetCalories} />

          <section
            aria-label="Body Mass Index (BMI) and Health Trajectory"
            className="space-y-4 rounded-3xl border border-emerald-200/60 bg-gradient-to-br from-[#f4fcf6] via-white to-[#eef7f2]/60 p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:border-emerald-500/20 dark:from-[#15251e] dark:via-[#16221d] dark:to-[#13201b] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-[#eef5f0]">
                    Body Mass Index (BMI) &amp; Health Trajectory
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-[#94a89e]">
                    World Health Organization (WHO) classification &amp; healthy range
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${categoryMeta.badgeClass}`}
              >
                {categoryMeta.label}
              </span>
            </div>

            <div className="relative pt-1" aria-hidden="true">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1c2b25]">
                <div className="w-[17.5%] bg-sky-400" />
                <div className="w-[32.5%] bg-emerald-500" />
                <div className="w-[25%] bg-amber-400" />
                <div className="w-[25%] bg-rose-400" />
              </div>
              <div
                className="absolute top-0 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-white bg-slate-900 shadow-md transition-all duration-300 motion-reduce:transition-none dark:border-[#16221d] dark:bg-[#eef5f0]"
                style={{ left: `${bmiMarkerPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-emerald-200/60 bg-white/90 p-3.5 shadow-sm dark:border-emerald-500/20 dark:bg-[#1c2b25]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-[#94a89e]">
                  Current Body Mass Index (BMI)
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">{bmi.value}</p>
              </div>

              <div className="rounded-2xl border border-violet-200/60 bg-white/90 p-3.5 shadow-sm dark:border-violet-400/20 dark:bg-[#1c2b25]">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-[#94a89e]">
                  <Scale className="h-3.5 w-3.5 text-violet-500 dark:text-violet-300" aria-hidden="true" />
                  <span>Effective Weight</span>
                </div>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
                  {effectiveWeightKg} kg
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-950/40 dark:text-emerald-100">
              <span className="font-medium text-emerald-900 dark:text-emerald-200">Healthy target weight bracket</span>
              <span className="font-semibold tabular-nums">
                {bmi.healthyMinKg}–{bmi.healthyMaxKg} kg
              </span>
            </div>

            {bonusDeficitCalories > 0 && (
              <p className="text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
                Exercise bonus deficit today:{' '}
                <span className="font-semibold">{bonusDeficitCalories} kcal</span>
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
