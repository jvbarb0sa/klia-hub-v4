import { Skeleton } from '@/components/ui/skeleton';

/**
 * Espelha a composição real do ClientDashboard, em coluna única:
 * header → spotlight → feed → cronograma → responsável.
 * (Antes desenhava um hero com chips e uma grade 2-col com um QuickAccess
 * que não existe mais — o skeleton prometia uma tela diferente da que carregava.)
 */

function HeaderSkeleton() {
  return (
    <div className="flex-shrink-0 border-b border-border bg-card px-5 pb-4 pt-5 md:px-7">
      <div className="flex flex-wrap items-baseline justify-between gap-6">
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-3.5 w-80" />
        </div>
        <Skeleton className="h-9 w-32 rounded-[6px]" />
      </div>
    </div>
  );
}

function SpotlightSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-36" />
      <div className="panel space-y-6 p-6 md:p-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="flex-1 space-y-5">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
            <div className="max-w-md space-y-2 pt-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-10" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          </div>
          <div className="flex shrink-0 flex-row gap-4 md:flex-col md:items-end">
            <Skeleton className="h-12 w-24" />
          </div>
        </div>
        <Skeleton className="h-14 w-full rounded-[6px]" />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[1, 2].map((i) => (
          <div key={i} className="panel space-y-2 p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-10" />
            </div>
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-14" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="space-y-4 px-5 pb-5 pt-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-start gap-3">
            <Skeleton className="h-8 w-8 shrink-0 rounded-[6px]" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-3 w-12" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ScheduleSkeleton() {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between px-5 pb-3 pt-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="space-y-1.5 border-t border-border px-5 py-4 md:py-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="grid grid-cols-[140px_1fr] items-center gap-3 py-1 md:grid-cols-[200px_1fr]">
            <div className="space-y-1">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-2.5 w-20" />
            </div>
            <Skeleton className="h-2.5 w-full rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ResponsibleSkeleton() {
  return (
    <div className="panel space-y-3 p-5">
      <Skeleton className="h-3 w-24" />
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-9 flex-1 rounded-[6px]" />
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex min-h-full w-full flex-col bg-background animate-in fade-in duration-200">
      <HeaderSkeleton />
      <div className="flex flex-1 flex-col gap-7 px-5 py-5 md:gap-5 md:px-7">
        <SpotlightSkeleton />
        <FeedSkeleton />
        <ScheduleSkeleton />
        <ResponsibleSkeleton />
      </div>
    </div>
  );
}
