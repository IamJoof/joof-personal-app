import { ChevronLeft, ChevronRight } from 'lucide-react';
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

export interface IntakeChartProps {
  logs: DailyLog[];
  targetCalories: number;
  onPreviousWeek?: () => void;
  onNextWeek?: () => void;
  canGoPreviousWeek?: boolean;
  canGoNextWeek?: boolean;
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
  onPreviousWeek,
  onNextWeek,
  canGoPreviousWeek = true,
  canGoNextWeek = true,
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
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
      <XAxis
        dataKey="label"
        tick={{ fontSize: 11, fill: '#64748b' }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        tick={{ fontSize: 11, fill: '#64748b' }}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        cursor={{ fill: '#f1f5f9', radius: 8 }}
        formatter={(value: number) => [`${value} kcal`, 'Consumed']}
        contentStyle={{
          borderRadius: '14px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
          fontSize: '12px',
        }}
      />
      {targetCalories > 0 && (
        <ReferenceLine
          y={targetCalories}
          stroke="#0f766e"
          strokeDasharray="4 4"
          strokeWidth={1.5}
        />
      )}
      <Bar dataKey="calories" fill="#059669" radius={[8, 8, 0, 0]} maxBarSize={36} />
    </BarChart>
  );

  return (
    <section
      aria-label="Weekly Calorie Intake"
      className="flex h-full flex-col justify-between space-y-5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Weekly Calorie Intake (Mon–Sun)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            Daily intake vs. {targetCalories} kcal target · 30-day history
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(onPreviousWeek || onNextWeek) && (
            <div className="flex items-center gap-1 rounded-2xl border border-slate-200/80 bg-[#f6f7f5] p-1">
              <button
                type="button"
                aria-label="Previous week"
                disabled={!canGoPreviousWeek}
                onClick={onPreviousWeek}
                className="rounded-xl p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next week"
                disabled={!canGoNextWeek}
                onClick={onNextWeek}
                className="rounded-xl p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
              Weekly Avg
            </p>
            <p className="mt-0.5 text-sm font-bold text-emerald-950 tabular-nums">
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
        className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-center sm:grid-cols-4 md:grid-cols-7"
      >
        {data.map((point) => (
          <li
            key={point.dateKey}
            className="rounded-2xl border border-slate-200/60 bg-[#f6f7f5] px-2 py-2"
          >
            <p className="truncate text-[10px] font-medium text-slate-500">{point.label}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900 tabular-nums">
              {point.calories} kcal
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
