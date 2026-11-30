import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { parseLocalDateKey } from '../../domain/date';
import type { DailyLog } from '../../types/health';

export interface WeightTrendChartProps {
  logs: DailyLog[];
  healthyMinKg: number;
  healthyMaxKg: number;
  headerToggle?: ReactNode;
}

interface WeightChartPoint {
  dateKey: string;
  label: string;
  weightKg: number | null;
}

interface LoggedWeightPoint {
  dateKey: string;
  label: string;
  weightKg: number;
}

function formatShortDateLabel(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function isValidWeight(weightKg: number | undefined): weightKg is number {
  return typeof weightKg === 'number' && Number.isFinite(weightKg) && weightKg > 0;
}

function formatWeightKg(weightKg: number): string {
  return `${Number(weightKg.toFixed(1))} kg`;
}

function formatDeltaKg(deltaKg: number): string {
  const formatted = deltaKg.toFixed(1);
  return deltaKg > 0 ? `+${formatted} kg` : `${formatted} kg`;
}

export function WeightTrendChart({
  logs,
  healthyMinKg,
  healthyMaxKg,
  headerToggle,
}: WeightTrendChartProps) {
  const chartData: WeightChartPoint[] = logs.map((log) => ({
    dateKey: log.dateKey,
    label: formatShortDateLabel(log.dateKey),
    weightKg: isValidWeight(log.weightKg) ? log.weightKg : null,
  }));

  const loggedPoints: LoggedWeightPoint[] = chartData.filter(
    (point): point is LoggedWeightPoint => point.weightKg !== null,
  );

  const latestPoint = loggedPoints[loggedPoints.length - 1] ?? null;
  const firstPoint = loggedPoints[0] ?? null;
  const deltaKg =
    loggedPoints.length >= 2 && latestPoint && firstPoint
      ? Number((latestPoint.weightKg - firstPoint.weightKg).toFixed(1))
      : null;

  const minWeight =
    loggedPoints.length > 0 ? Math.min(...loggedPoints.map((p) => p.weightKg)) : 0;
  const maxWeight =
    loggedPoints.length > 0 ? Math.max(...loggedPoints.map((p) => p.weightKg)) : 0;
  const yDomain: [number, number] = [Math.floor(minWeight - 1), Math.ceil(maxWeight + 1)];

  const hasResizeObserver = typeof ResizeObserver !== 'undefined';

  const renderChart = (dimensions?: { width: number; height: number }) => (
    <AreaChart
      data={chartData}
      width={dimensions?.width}
      height={dimensions?.height}
      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
    >
      <defs>
        <linearGradient id="weightTrendGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
      <XAxis
        dataKey="label"
        minTickGap={24}
        tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
        axisLine={false}
        tickLine={false}
      />
      <YAxis
        domain={yDomain}
        tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
        axisLine={false}
        tickLine={false}
      />
      <Tooltip
        formatter={(value: number) => [`${value} kg`, 'Weight']}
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
      {healthyMinKg > 0 && healthyMaxKg > healthyMinKg && (
        <ReferenceArea
          y1={healthyMinKg}
          y2={healthyMaxKg}
          fill="#10b981"
          fillOpacity={0.08}
          ifOverflow="hidden"
        />
      )}
      <Area
        type="monotone"
        dataKey="weightKg"
        connectNulls
        stroke="#8b5cf6"
        strokeWidth={2.5}
        fill="url(#weightTrendGradient)"
        dot={{ r: 3, fill: '#8b5cf6', strokeWidth: 0 }}
        activeDot={{ r: 5, fill: '#8b5cf6' }}
      />
    </AreaChart>
  );

  return (
    <section
      aria-label="Weight Trend"
      className="flex h-full flex-col justify-between space-y-5 rounded-3xl border border-emerald-200/60 bg-white/95 p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:border-emerald-500/20 dark:bg-[#16221d]/95 dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-[#eef5f0]">
            Weight Trend (30 Days)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-[#94a89e]">
            Logged body weight vs. {healthyMinKg}–{healthyMaxKg} kg healthy bracket
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {headerToggle}

          <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-500 to-purple-600 px-3.5 py-2 text-right text-white shadow-sm shadow-violet-600/20">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-100">
              Latest
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              {latestPoint ? formatWeightKg(latestPoint.weightKg) : '—'}
            </p>
          </div>

          {deltaKg !== null && (
            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/60 px-3.5 py-2 text-right dark:border-emerald-500/25 dark:bg-[#1c2b25]">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#94a89e]">
                30d Change
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
                {formatDeltaKg(deltaKg)}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="h-60 w-full">
        {loggedPoints.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-200/70 bg-emerald-50/30 px-6 text-center dark:border-emerald-500/25 dark:bg-[#1c2b25]/60">
            <p className="text-sm font-semibold text-slate-800 dark:text-[#eef5f0]">
              No weight entries logged in the last 30 days
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94a89e]">
              Log your weight on the Dashboard to start tracking your 30-day trend.
            </p>
          </div>
        ) : loggedPoints.length === 1 && latestPoint ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-violet-200/80 bg-violet-50/40 px-6 text-center dark:border-violet-500/25 dark:bg-violet-500/10">
            <p className="text-sm font-semibold text-slate-900 tabular-nums dark:text-[#eef5f0]">
              {formatWeightKg(latestPoint.weightKg)} logged on {latestPoint.label}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94a89e]">
              Log one more weigh-in to plot your 30-day trend line.
            </p>
          </div>
        ) : hasResizeObserver ? (
          <ResponsiveContainer width="100%" height={240} minWidth={200}>
            {renderChart()}
          </ResponsiveContainer>
        ) : (
          renderChart({ width: 320, height: 240 })
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100/80 pt-4 text-xs text-slate-500 tabular-nums dark:border-white/10 dark:text-[#94a89e]">
        <span>
          {loggedPoints.length} weigh-in{loggedPoints.length === 1 ? '' : 's'} in 30 days
        </span>
        <span>
          Healthy bracket: {healthyMinKg}–{healthyMaxKg} kg
        </span>
      </div>
    </section>
  );
}
