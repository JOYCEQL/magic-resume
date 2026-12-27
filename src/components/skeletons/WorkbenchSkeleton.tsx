import { cn } from "@/lib/utils";

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-md bg-secondary/80", className)}
    />
  );
}

const PAPER_LINES: Array<[x: number, y: number, width: number]> = [
  [16, 80, 170], [16, 88, 158], [16, 96, 166], [16, 104, 120],
  [16, 138, 60], [150, 138, 44], [16, 147, 172], [16, 155, 164], [16, 163, 150], [16, 171, 110],
  [16, 205, 72], [150, 205, 44], [16, 214, 168], [16, 222, 160], [16, 230, 132],
  [16, 264, 176], [16, 272, 150],
];

export function ResumePaperSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("skeleton-shimmer", className)}>
      <svg
        viewBox="0 0 210 297"
        preserveAspectRatio="xMidYMin meet"
        className="h-full w-full text-slate-900/[0.07]"
      >
        <g fill="currentColor">
          <rect x="16" y="18" width="24" height="31" rx="3" />
          <rect x="48" y="22" width="46" height="8" rx="2" />
          <rect x="48" y="35" width="30" height="5" rx="1.5" />
          <rect x="118" y="21" width="34" height="4" rx="1.5" />
          <rect x="118" y="29" width="42" height="4" rx="1.5" />
          <rect x="118" y="37" width="30" height="4" rx="1.5" />
          <rect x="164" y="21" width="28" height="4" rx="1.5" />
          <rect x="164" y="29" width="24" height="4" rx="1.5" />
          {[66, 124, 191, 250].map((y) => (
            <g key={y}>
              <rect x="16" y={y} width="30" height="6" rx="1.5" />
              <rect x="16" y={y + 9} width="178" height="0.8" />
            </g>
          ))}
          {PAPER_LINES.map(([x, y, width]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={width} height="3.6" rx="1.5" />
          ))}
        </g>
      </svg>
    </div>
  );
}

export function RichEditorSkeleton({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn(
        "min-h-[160px] rounded-lg border border-border bg-card overflow-hidden",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b border-border/70 px-3 py-2">
        <SkeletonBlock className="h-6 w-6" />
        <SkeletonBlock className="h-6 w-6" />
        <SkeletonBlock className="h-6 w-6" />
        <SkeletonBlock className="h-6 w-px rounded-none" />
        <SkeletonBlock className="h-6 w-6" />
        <SkeletonBlock className="h-6 w-6" />
        <SkeletonBlock className="ms-auto h-6 w-16 rounded-full" />
      </div>
      <div className="space-y-2.5 p-3.5">
        <SkeletonBlock className="h-3.5 w-[92%]" />
        <SkeletonBlock className="h-3.5 w-[84%]" />
        <SkeletonBlock className="h-3.5 w-[68%]" />
      </div>
    </div>
  );
}

export function WorkbenchSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex h-dvh w-full flex-col overflow-hidden bg-background"
    >
      {/* Top EditorHeader bar */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-6">
        <div className="flex items-center gap-4">
          <SkeletonBlock className="h-7 w-24" />
          <SkeletonBlock className="h-8 w-48 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonBlock className="h-8 w-8 rounded-md" />
          <SkeletonBlock className="h-8 w-8 rounded-md" />
          <SkeletonBlock className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* Desktop 3-column workbench skeleton */}
      <div className="hidden min-h-0 flex-1 md:flex">
        {/* SidePanel */}
        <div className="w-[20%] shrink-0 space-y-3 border-e border-border p-4">
          <SkeletonBlock className="h-5 w-16" />
          {Array.from({ length: 6 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>

        {/* EditPanel */}
        <div className="w-[32%] shrink-0 space-y-4 border-e border-border p-4">
          <SkeletonBlock className="h-14 w-full rounded-lg" />
          <div className="space-y-3 rounded-lg border border-border/70 p-4">
            <SkeletonBlock className="h-4 w-24" />
            <div className="grid grid-cols-2 gap-3">
              <SkeletonBlock className="h-9 w-full" />
              <SkeletonBlock className="h-9 w-full" />
            </div>
            <SkeletonBlock className="h-9 w-full" />
            <SkeletonBlock className="h-9 w-full" />
            <SkeletonBlock className="h-24 w-full" />
          </div>
        </div>

        {/* PreviewPanel */}
        <div className="flex min-w-0 flex-1 items-start justify-center overflow-hidden bg-gray-100 p-6 dark:bg-background">
          <div className="aspect-[210/297] h-full max-h-[820px] rounded-sm bg-white p-6 shadow-md">
            <ResumePaperSkeleton className="h-full w-full" />
          </div>
        </div>
      </div>

      {/* Mobile single-column skeleton */}
      <div className="flex flex-1 flex-col gap-4 p-4 md:hidden">
        <SkeletonBlock className="h-12 w-full rounded-lg" />
        <SkeletonBlock className="h-32 w-full rounded-lg" />
        <SkeletonBlock className="h-40 w-full rounded-lg" />
      </div>
    </div>
  );
}
