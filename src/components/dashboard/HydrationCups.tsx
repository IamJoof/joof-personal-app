import { Droplet } from 'lucide-react';

interface HydrationCupsProps {
  waterMl: number;
  waterTargetMl: number;
  onSetWater: (ml: number) => void;
}

const DEFAULT_WATER_TARGET_ML = 2000;
const MIN_CUPS = 4;
const MAX_CUPS = 8;

export function HydrationCups({
  waterMl,
  waterTargetMl,
  onSetWater,
}: HydrationCupsProps) {
  const safeTarget =
    Number.isFinite(waterTargetMl) && waterTargetMl > 0
      ? waterTargetMl
      : DEFAULT_WATER_TARGET_ML;
  const safeWaterMl = Number.isFinite(waterMl) && waterMl > 0 ? waterMl : 0;

  const cupCount = Math.min(
    MAX_CUPS,
    Math.max(MIN_CUPS, Math.round(safeTarget / 250)),
  );

  const cupThresholds = Array.from({ length: cupCount }, (_, index) =>
    index === cupCount - 1
      ? Math.round(safeTarget)
      : Math.round((safeTarget * (index + 1)) / cupCount),
  );

  const filledCount = cupThresholds.filter(
    (threshold) => safeWaterMl >= threshold,
  ).length;

  const handleCupClick = (cupIndex: number) => {
    const cupNumber = cupIndex + 1;
    if (cupNumber === filledCount) {
      const previousThreshold = cupNumber > 1 ? cupThresholds[cupNumber - 2] : 0;
      onSetWater(previousThreshold);
      return;
    }

    onSetWater(cupThresholds[cupIndex]);
  };

  return (
    <div
      role="group"
      aria-label="Hydration cups"
      className="grid grid-cols-4 gap-1.5"
    >
      {cupThresholds.map((thresholdMl, index) => {
        const cupNumber = index + 1;
        const isFilled = cupNumber <= filledCount;

        return (
          <button
            key={cupNumber}
            type="button"
            aria-pressed={isFilled}
            aria-label={`Set water to ${thresholdMl} ml (cup ${cupNumber} of ${cupCount})`}
            onClick={() => handleCupClick(index)}
            className={`flex h-8 items-center justify-center rounded-xl border transition-all active:scale-95 motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              isFilled
                ? 'border-sky-300 bg-sky-100/90 text-sky-600 shadow-xs shadow-sky-500/15 hover:bg-sky-200/80 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300 dark:hover:bg-sky-500/30'
                : 'border-sky-200/70 bg-white/80 text-slate-300 hover:border-sky-300 hover:text-sky-400 dark:border-sky-400/20 dark:bg-[#1c2b25] dark:text-[#4e635a] dark:hover:border-sky-400/40 dark:hover:text-sky-300'
            }`}
          >
            <Droplet
              className={`h-4 w-4 ${isFilled ? 'fill-sky-500 text-sky-600 dark:fill-sky-400 dark:text-sky-300' : ''}`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
