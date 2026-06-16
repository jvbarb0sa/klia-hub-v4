import { Skeleton } from '@/components/ui/skeleton';

function HeroSkeleton() {
  return (
    <div className="rounded-[10px] border border-border bg-card p-5 md:p-6 space-y-4">
      {/* Top accent line */}
      <Skeleton className="h-[3px] w-24 rounded-full" />
      {/* Greeting + subtitle */}
      <div className="space-y-2">
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-3.5 w-80" />
      </div>
      {/* KPI chips row */}
      <div className="flex flex-wrap gap-3 pt-1">
        {[120, 100, 140, 110].map((w, i) => (
          <Skeleton key={i} className="h-9 rounded-[6px]" style={{ width: w }} />
        ))}
      </div>
    </div>
  );
}

function SpotlightSkeleton() {
  return (
    <div className="rounded-[10px] border border-border bg-card p-5 md:p-6 space-y-5">
      {/* Title row */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-20" />
      </div>
      {/* Stage segments */}
      <div className="flex gap-1 w-full">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex-1 space-y-1.5">
            <Skeleton className="h-[6px] w-full rounded-full" />
            <Skeleton className="h-2.5 w-3/4" />
          </div>
        ))}
      </div>
      {/* Bottom row */}
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-36" />
      </div>
      {/* Compact cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
        {[1, 2].map(i => (
          <div key={i} className="rounded-[8px] border border-border/50 p-4 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
            <div className="flex gap-1">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-[4px] flex-1 rounded-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="rounded-[10px] border border-border bg-card p-5 space-y-4">
      <Skeleton className="h-4 w-32" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-start gap-3">
          <Skeleton className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px] shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-3 w-12" />
        </div>
      ))}
    </div>
  );
}

function QuickAccessSkeleton() {
  return (
    <div className="rounded-[10px] border border-border bg-card p-5 space-y-3">
      <Skeleton className="h-4 w-28" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-1">
          <Skeleton className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-[6px]" />
          <Skeleton className="h-3.5 flex-1" />
          <Skeleton className="h-4 w-4 rounded" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="w-full p-5 md:p-8 flex flex-col space-y-5 animate-in fade-in duration-200">
      <HeroSkeleton />
      <SpotlightSkeleton />
      <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-4">
        <FeedSkeleton />
        <QuickAccessSkeleton />
      </div>
    </div>
  );
}
