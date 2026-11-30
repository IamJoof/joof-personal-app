import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { parseLocalDateKey } from '../../domain/date';
import { sumDailyNutrition } from '../../domain/nutrition';
import type { DailyLog } from '../../types/health';

export interface WeekOption {
  value: string;
  label: string;
}

export interface IntakeChartProps {
  logs: DailyLog[];
  targetCalories: number;
  weekOptions?: WeekOption[];
  selectedWeekValue?: string;
  onSelectWeek?: (weekDateKey: string) => void;
  headerToggle?: ReactNode;
}

interface ChartPoint {
  dateKey: string;
  label: string;
  calories: number;
}

function formatDayLabel(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
  });
}

export function IntakeChart({
  logs,
  targetCalories,
  weekOptions,
  selectedWeekValue,
  onSelectWeek,
  headerToggle,
}: IntakeChartProps) {
  const data: ChartPoint[] = logs.map((log) => ({
    dateKey: log.dateKey,
    label: formatDayLabel(log.dateKey),
    calories: sumDailyNutrition(log.meals).calories,
  }));

  const totalCalories = data.reduce((sum, point) => sum + point.calories, 0);
  const averageCalories = data.length > 0 ? Math.round(totalCalories / data.length) : 0;

  const hasResizeObserver = typeof ResizeObserver !== 'undefined';

  const renderChart = (dimensions?: { width: number; height: number }) => (
    <BarChart
      data={data}
      width={dimensions?.width}
      height={dimensions?.height}
      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
    >
      <defs>
        <linearGradient id="calorieBarGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
      <XAxis
        dataKey="label"
        tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        cursor={{ fill: 'var(--chart-cursor)', radius: 8 }}
        formatter={(value: number) => [`${value} kcal`, 'Consumed']}
        contentStyle={{
          backgroundColor: 'var(--chart-tooltip-bg)',
          border: '1px solid var(--chart-tooltip-border)',
          color: 'var(--chart-tooltip-text)',
          borderRadius: '16px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
          fontSize: '12px',
        }}
        labelStyle={{ color: 'var(--chart-tooltip-label)', fontWeight: 600 }}
        itemStyle={{ color: 'var(--chart-tooltip-text)' }}
      />
      {targetCalories > 0 && (
        <ReferenceLine
          y={targetCalories}
          stroke="var(--chart-ref-line)"
          strokeDasharray="4 4"
          strokeWidth={1.5}
        />
      )}
      <Bar
        dataKey="calories"
        fill="url(#calorieBarGradient)"
        radius={[10, 10, 4, 4]}
        maxBarSize={38}
      />
    </BarChart>
  );

  return (
    <section
      aria-label="Weekly Calorie Intake"
      className="flex h-full flex-col justify-between space-y-5 rounded-3xl border border-emerald-200/60 bg-white/95 p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:border-emerald-500/20 dark:bg-[#16221d]/95 dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-[#eef5f0]">
            Weekly Calorie Intake (Mon–Sun)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">
            Daily intake vs. {targetCalories} kcal target · 30-day history
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {headerToggle}
          {weekOptions && weekOptions.length > 0 && onSelectWeek && (
            <select
              aria-label="Select week"
              value={selectedWeekValue ?? weekOptions[0].value}
              onChange={(event) => onSelectWeek(event.target.value)}
              className="rounded-2xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors motion-reduce:transition-none hover:bg-white focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-emerald-500/25 dark:bg-[#1c2b25] dark:text-[#eef5f0] dark:hover:bg-[#21332c] dark:focus:bg-[#21332c]"
            >
              {weekOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}

          <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-500 to-teal-600 px-3.5 py-2 text-right text-white shadow-sm shadow-emerald-600/20">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-100">
              Weekly Avg
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              {averageCalories} kcal
            </p>
          </div>
        </div>
      </div>

      <div className="h-60 w-full">
        {hasResizeObserver ? (
          <ResponsiveContainer width="100%" height={240} minWidth={200}>
            {renderChart()}
          </ResponsiveContainer>
        ) : (
          renderChart({ width: 320, height: 240 })
        )}
      </div>

      <ul
        aria-label="Weekly calorie breakdown"
        className="grid grid-cols-2 gap-2 border-t border-emerald-100/80 pt-4 text-center dark:border-white/10 sm:grid-cols-4 md:grid-cols-7"
      >
        {data.map((point) => (
          <li
            key={point.dateKey}
            className={`rounded-2xl border px-2 py-2 transition-colors motion-reduce:transition-none ${
              point.calories > 0
                ? 'border-emerald-200/70 bg-emerald-50/45 dark:border-emerald-500/25 dark:bg-emerald-500/10'
                : 'border-slate-200/60 bg-[#f6f7f5] dark:border-white/10 dark:bg-[#1c2b25]'
            }`}
          >
            <p className="truncate text-[10px] font-medium text-slate-500 dark:text-[#94a89e]">{point.label}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900 tabular-nums dark:text-[#eef5f0]">
              {point.calories} kcal
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
