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

function formatWeekOptionLabel(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  const day = date.getDate();
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
  return `${day} - ${month} - ${weekday}`;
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
    badgeClass: 'border border-sky-200 bg-sky-50 text-sky-800',
  },
  normal: {
    label: 'Normal',
    badgeClass: 'border border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  overweight: {
    label: 'Overweight',
    badgeClass: 'border border-amber-200 bg-amber-50 text-amber-800',
  },
  obese: {
    label: 'Obese',
    badgeClass: 'border border-rose-200 bg-rose-50 text-rose-800',
  },
};

export function AnalyticsView() {
  const {
    recentLogs,
    dailyLog,
    profile,
    selectedDate,
    earliestHistoryDate,
    setSelectedDate,
  } = useHealth();
  const { bmi, budget, consumed, bonusDeficitCalories } = useDailySummary();

  const effectiveWeightKg = dailyLog.weightKg ?? profile.weightKg;
  const categoryMeta = BMI_CATEGORY_STYLES[bmi.category];

  const todayDateKey = shiftDateKey(earliestHistoryDate, HISTORY_RETENTION_DAYS - 1);
  const weekOptions = buildWeekOptions(todayDateKey, earliestHistoryDate);
  const activeWeekMonday = getWeekDateKeys(selectedDate)[0];
  const selectedWeekValue = weekOptions.some((opt) => opt.value === activeWeekMonday)
    ? activeWeekMonday
    : weekOptions[weekOptions.length - 1]?.value;

  return (
    <div className="space-y-6">
      <header className="px-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Analytics</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Weekly trends (Mon–Sun), 30-day history, macro completion &amp; health trajectory
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <IntakeChart
            logs={recentLogs}
            targetCalories={budget.targetCalories}
            weekOptions={weekOptions}
            selectedWeekValue={selectedWeekValue}
            onSelectWeek={(weekDateKey) => setSelectedDate(weekDateKey)}
          />
        </div>

        <div className="space-y-5 lg:col-span-5">
          <MacroRings consumed={consumed} targetCalories={budget.targetCalories} />

          <section
            aria-label="Body Mass Index (BMI) and Health Trajectory"
            className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Body Mass Index (BMI) &amp; Health Trajectory
                  </h2>
                  <p className="text-xs text-slate-500">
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

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-slate-200/60 bg-[#f6f7f5] p-3.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Current Body Mass Index (BMI)
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">{bmi.value}</p>
              </div>

              <div className="rounded-2xl border border-slate-200/60 bg-[#f6f7f5] p-3.5">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Scale className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Effective Weight</span>
                </div>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                  {effectiveWeightKg} kg
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950">
              <span className="font-medium text-emerald-900">Healthy target weight bracket</span>
              <span className="font-semibold tabular-nums">
                {bmi.healthyMinKg}–{bmi.healthyMaxKg} kg
              </span>
            </div>

            {bonusDeficitCalories > 0 && (
              <p className="text-xs text-emerald-800 tabular-nums">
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
