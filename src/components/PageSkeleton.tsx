import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';

interface PageSkeletonProps {
  variant?: 'dashboard' | 'table' | 'cards' | 'detail' | 'financial' | 'timeline' | 'profile' | 'chat';
}

/* ── Reusable atoms ── */
function SkeletonHeader({ withAction = true }: { withAction?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="space-y-2">
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-4 w-52" />
      </div>
      {withAction && <Skeleton className="h-9 w-28" />}
    </div>
  );
}

function SkeletonKpiRow({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-2 lg:grid-cols-${count} gap-3 md:gap-4`}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4 space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-10 sm:h-7 w-24" />
            <Skeleton className="h-2 w-full rounded-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function SkeletonTableRows({ rows = 5 }: { rows?: number }) {
  return (
    <Card>
      <CardHeader className="p-4">
        <Skeleton className="h-9 w-full md:w-64 rounded-lg" />
      </CardHeader>
      <Separator />
      <CardContent className="p-0">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3 border-b border-border last:border-b-0">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SkeletonCardGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/* ── Variant layouts ── */
export function PageSkeleton({ variant = 'table' }: PageSkeletonProps) {
  const content = (() => {
  if (variant === 'dashboard') {
    return (
      <div className="flex-1 flex flex-col w-full h-full overflow-hidden">
        {/* Header Hero */}
        <div className="flex-shrink-0 px-4 md:px-8 pt-5 pb-4 border-b border-border bg-card space-y-4">
          <header className="flex flex-col gap-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3 w-32" />
          </header>
        </div>

        <div className="flex-1 flex flex-col min-h-0 px-4 md:px-8 py-5 space-y-8 pb-24 md:pb-8 overflow-y-auto">
          {/* KPIs */}
          <SkeletonKpiRow count={4} />

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              {/* Critical Missions Mock */}
              <Card>
                <CardHeader className="px-5 py-3"><Skeleton className="h-4 w-28" /></CardHeader>
                <Separator />
                <CardContent className="p-0">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-5 py-3 border-b border-border last:border-b-0">
                      <Skeleton className="h-8 w-8 rounded-lg" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-2.5 w-1/2" />
                      </div>
                      <Skeleton className="h-5 w-14 rounded-full" />
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Active Bottlenecks Mock */}
              <Card>
                <CardHeader className="px-5 py-3"><Skeleton className="h-4 w-36" /></CardHeader>
                <Separator />
                <CardContent className="p-0">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-3 px-5 py-3 border-b border-border last:border-b-0">
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-1/2" />
                        <Skeleton className="h-2.5 w-1/3" />
                      </div>
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-4 space-y-8">
              <section className="space-y-3">
                <Skeleton className="h-3 w-32 ml-1" />
                <div className="p-4 rounded-[6px] border border-border bg-card space-y-4">
                  {Array.from({ length: 2 }).map((_, i) => (
                     <div key={i} className="space-y-2">
                       <Skeleton className="h-4 w-3/4" />
                       <Skeleton className="h-3 w-1/2" />
                     </div>
                  ))}
                </div>
              </section>
              <section className="space-y-3">
                <Skeleton className="h-3 w-24 ml-1" />
                <div className="p-4 rounded-[6px] border border-border bg-card h-24 flex items-center justify-center">
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'cards') {
    return (
      <div className="p-4 md:p-7 space-y-6">
        <SkeletonHeader />
        <SkeletonCardGrid count={6} />
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div className="p-4 md:p-7 space-y-5">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-3 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
        {/* Hero card */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-36" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-5 w-24" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        {/* Tabs placeholder */}
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-lg" />
          ))}
        </div>
        {/* Content */}
        <SkeletonTableRows rows={4} />
      </div>
    );
  }

  if (variant === 'financial') {
    return (
      <div className="p-4 md:p-7 space-y-5">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4" />
          <Skeleton className="h-4 w-32" />
        </div>
        {/* Financial hero */}
        <Card>
          <CardContent className="p-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-10 sm:h-7 w-28" />
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        {/* Table */}
        <SkeletonTableRows rows={5} />
        {/* Chart + Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <Card className="lg:col-span-3">
            <CardContent className="p-5">
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardContent className="p-5 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 sm:h-10 sm:h-8 sm:w-8 rounded-full" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2.5 w-1/2" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (variant === 'timeline') {
    return (
      <div className="p-4 md:p-7 space-y-6">
        <SkeletonHeader />
        <Card>
          <CardContent className="p-5">
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (variant === 'profile') {
    return (
      <div className="p-4 md:p-7 space-y-6">
        <Card>
          <CardContent className="p-6 flex items-center gap-5">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-52" />
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'chat') {
    return (
      <div className="flex h-full">
        {/* Conversation list */}
        <div className="w-80 border-r border-border p-4 space-y-3">
          <Skeleton className="h-9 w-full rounded-lg" />
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-2">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-2.5 w-full" />
              </div>
            </div>
          ))}
        </div>
        {/* Chat area */}
        <div className="flex-1 p-5 space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="flex-1" />
          <Skeleton className="h-12 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  // Default: table variant
  return (
    <div className="p-4 md:p-7 space-y-6">
      <SkeletonHeader />
      <SkeletonTableRows rows={6} />
    </div>
  );
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {content}
    </motion.div>
  );
}

/* ── Exported sub-skeletons for inline use ── */
export { SkeletonKpiRow, SkeletonTableRows, SkeletonCardGrid, SkeletonHeader };
