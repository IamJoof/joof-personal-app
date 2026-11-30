import { Clock, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatLocalTimeSnapshot, getUserTimeZone } from '../../domain/date';

interface LiveClockProps {
  timeZone?: string;
  locale?: string;
}

export function LiveClock({ timeZone, locale }: LiveClockProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const resolvedTimeZone = useMemo(() => timeZone ?? getUserTimeZone(), [timeZone]);
  const snapshot = formatLocalTimeSnapshot(now, {
    timeZone: resolvedTimeZone,
    locale,
  });

  const showTimeZoneAbbr =
    snapshot.timeZoneAbbr.length > 0 && snapshot.timeZoneAbbr !== snapshot.locationLabel;

  return (
    <div
      aria-label="Current local time"
      className="inline-flex items-center gap-2 rounded-full border border-emerald-200/70 bg-white/90 px-3 py-1.5 text-xs shadow-sm backdrop-blur-md dark:border-emerald-500/20 dark:bg-[#16221d]/90"
    >
      <span className="inline-flex min-w-0 items-center gap-1 text-slate-600 dark:text-[#94a89e]">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <span className="max-w-[96px] truncate font-medium sm:max-w-none">
          {snapshot.locationLabel}
        </span>
      </span>

      <span aria-hidden="true" className="h-3 w-px shrink-0 bg-emerald-200/80 dark:bg-emerald-500/25" />

      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
        <time
          dateTime={snapshot.isoDateTime}
          className="whitespace-nowrap font-semibold tabular-nums text-slate-900 dark:text-[#eef5f0]"
        >
          {snapshot.timeText}
        </time>
      </span>

      {showTimeZoneAbbr && (
        <span className="hidden rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25 sm:inline-flex">
          {snapshot.timeZoneAbbr}
        </span>
      )}
    </div>
  );
}

