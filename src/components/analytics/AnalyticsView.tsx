import { Activity, Scale } from 'lucide-react';
import { useHealth } from '../../state/HealthContext';
import { useDailySummary } from '../../state/useDailySummary';
import type { BmiCategory } from '../../types/health';
import { IntakeChart } from './IntakeChart';
import { MacroRings } from './MacroRings';

const BMI_CATEGORY_STYLES: Record<BmiCategory, { label: string; badgeClass: string }> = {
  underweight: {
    label: 'Underweight',
    badgeClass: 'bg-pastel-sky text-sky-900',
  },
  normal: {
    label: 'Normal',
    badgeClass: 'bg-pastel-sage text-emerald-900',
  },
  overweight: {
    label: 'Overweight',
    badgeClass: 'bg-pastel-peach text-amber-900',
  },
  obese: {
    label: 'Obese',
    badgeClass: 'bg-pastel-rose text-rose-900',
  },
};

export function AnalyticsView() {
  const { recentLogs, dailyLog, profile } = useHealth();
  const { bmi, budget, consumed, bonusDeficitCalories } = useDailySummary();

  const effectiveWeightKg = dailyLog.weightKg ?? profile.weightKg;
  const categoryMeta = BMI_CATEGORY_STYLES[bmi.category];

  return (
    <div className="space-y-5">
      <header className="px-1">
        <h1 className="text-xl font-semibold text-slate-900">Analytics</h1>
        <p className="text-xs text-slate-500">
          7-day trends, macro completion &amp; health trajectory
        </p>
      </header>

      <IntakeChart logs={recentLogs} targetCalories={budget.targetCalories} />

      <MacroRings consumed={consumed} targetCalories={budget.targetCalories} />

      <section
        aria-label="BMI and Health Trajectory"
        className="rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-pastel-lavender text-slate-800">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                BMI &amp; Health Trajectory
              </h2>
              <p className="text-xs text-slate-500">WHO classification &amp; healthy range</p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${categoryMeta.badgeClass}`}
          >
            {categoryMeta.label}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-[#faf9f6] p-3">
            <p className="text-[11px] font-medium text-slate-500">Current BMI</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{bmi.value}</p>
          </div>

          <div className="rounded-2xl bg-[#faf9f6] p-3">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Effective Weight</span>
            </div>
            <p className="mt-1 text-2xl font-bold text-slate-900">{effectiveWeightKg} kg</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-pastel-sage/60 px-3.5 py-2.5 text-xs text-slate-800">
          <span className="font-medium">Healthy target weight bracket</span>
          <span className="font-semibold">
            {bmi.healthyMinKg}–{bmi.healthyMaxKg} kg
          </span>
        </div>

        {bonusDeficitCalories > 0 && (
          <p className="text-xs text-emerald-800">
            Exercise bonus deficit today: <span className="font-semibold">{bonusDeficitCalories} kcal</span>
          </p>
        )}
      </section>
    </div>
  );
}
