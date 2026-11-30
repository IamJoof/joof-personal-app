import {
  Bar,
  BarChart,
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

export function IntakeChart({ logs, targetCalories }: IntakeChartProps) {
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
      margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
    >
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
        formatter={(value: number) => [`${value} kcal`, 'Consumed']}
        contentStyle={{
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          fontSize: '12px',
        }}
      />
      {targetCalories > 0 && (
        <ReferenceLine
          y={targetCalories}
          stroke="#0f172a"
          strokeDasharray="4 4"
          strokeWidth={1.5}
        />
      )}
      <Bar dataKey="calories" fill="#f59e0b" radius={[8, 8, 0, 0]} maxBarSize={32} />
    </BarChart>
  );

  return (
    <section
      aria-label="7-Day Calorie Intake"
      className="rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm space-y-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">7-Day Calorie Intake</h2>
          <p className="text-xs text-slate-500">Daily intake vs. {targetCalories} kcal target</p>
        </div>
        <div className="rounded-2xl bg-pastel-peach px-3 py-1.5 text-right">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            7-Day Avg
          </p>
          <p className="text-sm font-semibold text-slate-900">{averageCalories} kcal</p>
        </div>
      </div>

      <div className="h-52 w-full">
        {hasResizeObserver ? (
          <ResponsiveContainer width="100%" height={208} minWidth={200}>
            {renderChart()}
          </ResponsiveContainer>
        ) : (
          renderChart({ width: 320, height: 208 })
        )}
      </div>

      <ul
        aria-label="7-day calorie breakdown"
        className="grid grid-cols-7 gap-1 border-t border-slate-100 pt-3 text-center"
      >
        {data.map((point) => (
          <li key={point.dateKey} className="rounded-xl bg-[#faf9f6] px-1 py-1.5">
            <p className="truncate text-[10px] font-medium text-slate-500">{point.label}</p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-800">
              {point.calories} kcal
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
