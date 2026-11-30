import { Droplets, Dumbbell, Scale, X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

export type QuickLogKind = 'water' | 'weight' | 'exercise';

interface QuickLogModalProps {
  kind: QuickLogKind;
  initialValue: number;
  selectedDate: string;
  onSave: (value: number) => void;
  onClose: () => void;
}

const MODAL_CONFIG: Record<
  QuickLogKind,
  {
    title: string;
    label: string;
    unit: string;
    step: string;
    min: number;
    max: number;
    allowZero: boolean;
    icon: ReactNode;
    badgeClass: string;
  }
> = {
  water: {
    title: 'Log Water Intake',
    label: 'Water intake (ml)',
    unit: 'ml',
    step: '50',
    min: 0,
    max: 50000,
    allowZero: true,
    icon: <Droplets className="w-5 h-5" aria-hidden="true" />,
    badgeClass: 'bg-gradient-to-br from-sky-400 to-cyan-500 text-white shadow-sm shadow-sky-500/20',
  },
  weight: {
    title: 'Log Scale Weight',
    label: 'Scale weight (kg)',
    unit: 'kg',
    step: '0.1',
    min: 0.1,
    max: 500,
    allowZero: false,
    icon: <Scale className="w-5 h-5" aria-hidden="true" />,
    badgeClass:
      'bg-gradient-to-br from-violet-400 to-purple-500 text-white shadow-sm shadow-violet-500/20',
  },
  exercise: {
    title: 'Log Burned Exercise',
    label: 'Exercise calories (kcal)',
    unit: 'kcal',
    step: '10',
    min: 0,
    max: 20000,
    allowZero: true,
    icon: <Dumbbell className="w-5 h-5" aria-hidden="true" />,
    badgeClass:
      'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20',
  },
};

export function QuickLogModal({
  kind,
  initialValue,
  selectedDate,
  onSave,
  onClose,
}: QuickLogModalProps) {
  const config = MODAL_CONFIG[kind];
  const [rawValue, setRawValue] = useState<string>(String(initialValue));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = rawValue.trim();
    if (trimmed === '') {
      setError('Please enter a valid number.');
      return;
    }

    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || (!config.allowZero && parsed <= 0)) {
      setError(
        config.allowZero
          ? 'Please enter a non-negative number.'
          : 'Please enter a positive number greater than 0.',
      );
      return;
    }
    if (parsed > config.max) {
      setError(`Please enter a value up to ${config.max} ${config.unit}.`);
      return;
    }

    setError(null);
    onSave(parsed);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-log-modal-title"
        className="w-full max-w-sm rounded-3xl border border-emerald-200/70 bg-white p-5 sm:p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${config.badgeClass}`}
            >
              {config.icon}
            </span>
            <div>
              <h2
                id="quick-log-modal-title"
                className="text-base font-semibold tracking-tight text-slate-900"
              >
                {config.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{selectedDate}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="quick-log-input"
              className="block text-xs font-semibold text-slate-700"
            >
              {config.label}
            </label>
            <div className="mt-1.5 flex items-center gap-2.5">
              <input
                id="quick-log-input"
                type="number"
                inputMode="decimal"
                step={config.step}
                min={config.min}
                max={config.max}
                value={rawValue}
                onChange={(event) => {
                  setRawValue(event.target.value);
                  if (error) setError(null);
                }}
                autoFocus
                className="w-full rounded-xl border border-slate-200 bg-[#f6f7f5] px-3.5 py-2.5 text-sm font-medium text-slate-900 tabular-nums transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <span className="text-xs font-semibold text-slate-500 shrink-0">{config.unit}</span>
            </div>

            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 hover:from-emerald-600 hover:to-teal-700 transition-all motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
