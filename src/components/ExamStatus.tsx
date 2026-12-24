import { LoaderCircle, RefreshCw } from 'lucide-react';

import { ModeQuestion } from '@/components/ModeQuestion';
import { Button } from '@/components/ui/button';
import { useCalendar } from '@/hooks/use-calendar';
import { useQueryChoice } from '@/hooks/use-query-choice';
import { dateRange, modes, type Status } from '@/lib/calendar';
import { countdown, t } from '@/lib/i18n';

const source =
  'https://finki.ukim.mk/studii-2/akademski-resursi-i-raspored/akademski-kalendar/';

const Session = ({
  awaitingDates,
  loading,
  retry,
  status,
}: {
  awaitingDates: boolean;
  loading: boolean;
  retry: () => void;
  status: null | Status;
}) => {
  if (!status) {
    return loading ? (
      <p className="flex items-center gap-2 text-muted-foreground">
        <LoaderCircle
          aria-hidden="true"
          className="size-5 motion-safe:animate-spin"
        />
        {t.loading}
      </p>
    ) : (
      <div className="flex flex-col items-center gap-4">
        <p className="text-lg font-medium">
          {awaitingDates ? t.unpublished : t.unavailable}
        </p>
        {!awaitingDates && (
          <Button
            className="cursor-pointer"
            onClick={retry}
            type="button"
            variant="outline"
          >
            <RefreshCw
              aria-hidden="true"
              className="size-4"
            />
            {t.retry}
          </Button>
        )}
        <a
          className="text-sm text-primary underline underline-offset-4"
          href={source}
        >
          {t.calendar}
        </a>
      </div>
    );
  }

  const copy = t[status.mode];
  const [before, after] = (status.active ? copy.ends : copy.starts).split(
    '{time}',
    2,
  );
  return (
    <>
      <p className="text-[clamp(7.25rem,20vmin,12rem)] [&:lang(tr)]:text-[min(25vw,clamp(7.25rem,20vmin,12rem))] leading-[0.9] font-extrabold text-primary">
        {status.active ? t.yes : t.no}
      </p>
      <div className="grid gap-1 self-end pt-8 text-[0.9375rem] text-balance text-muted-foreground sm:text-base">
        <p>
          {before}
          <strong className="font-semibold whitespace-nowrap text-foreground">
            {countdown(status.days)}
          </strong>
          {after}
        </p>
        <p className="text-sm">
          <span className="sr-only">{t.source}, </span>
          {dateRange(status, t.months)}
        </p>
      </div>
    </>
  );
};

export const ExamStatus = () => {
  const [selected, onChange] = useQueryChoice('mode', modes);
  const { awaitingDates, loading, retry, status } = useCalendar(selected);
  const mode = selected ?? status?.mode ?? 'exams';

  return (
    <div className="grid min-h-max min-w-0 grid-rows-[1fr_auto_auto_1fr] justify-items-center text-center">
      <ModeQuestion
        mode={mode}
        onChange={onChange}
      />
      {/* The live region spans the answer and the bottom row of calendar details. */}
      <div
        aria-atomic="true"
        aria-live="polite"
        className="row-span-2 grid grid-rows-subgrid justify-items-center pt-6 sm:pt-8"
      >
        <Session
          awaitingDates={awaitingDates}
          loading={loading}
          retry={retry}
          status={status}
        />
      </div>
    </div>
  );
};
