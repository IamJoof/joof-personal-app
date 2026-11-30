import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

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
  },
  weight: {
    title: 'Log Scale Weight',
    label: 'Scale weight (kg)',
    unit: 'kg',
    step: '0.1',
    min: 0.1,
    max: 500,
    allowZero: false,
  },
  exercise: {
    title: 'Log Burned Exercise',
    label: 'Exercise calories (kcal)',
    unit: 'kcal',
    step: '10',
    min: 0,
    max: 20000,
    allowZero: true,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-log-modal-title"
        className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="quick-log-modal-title" className="text-base font-semibold text-slate-900">
              {config.title}
            </h2>
            <p className="text-xs text-slate-500">{selectedDate}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="quick-log-input"
              className="block text-xs font-medium text-slate-700"
            >
              {config.label}
            </label>
            <div className="mt-1.5 flex items-center gap-2">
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
                className="w-full rounded-2xl border border-slate-200 bg-[#faf9f6] px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
              />
              <span className="text-xs font-medium text-slate-500">{config.unit}</span>
            </div>

            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-2xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
