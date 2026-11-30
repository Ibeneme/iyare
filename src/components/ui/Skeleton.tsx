import "./skeleton.css";
import React from "react";

/**
 * Shimmer skeletons that mirror the shape of the content they stand in for, so pages don't jump
 * when data arrives. Everything is decorative (aria-hidden); the wrappers announce "Loading".
 */

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export const SkeletonBlock: React.FC<{ w?: number | string; h?: number | string; circle?: boolean; pill?: boolean; className?: string; style?: React.CSSProperties }> = ({
  w, h = 14, circle, pill, className = "", style,
}) => <span aria-hidden="true" className={cx("sk", circle && "sk--circle", pill && "sk--pill", className)} style={{ width: w, height: h, ...style }} />;

/** A few lines of text; the last line is shorter. */
export const SkeletonText: React.FC<{ lines?: number; className?: string }> = ({ lines = 3, className = "" }) => (
  <div className={cx("space-y-2", className)} aria-hidden="true">
    {Array.from({ length: lines }).map((_, i) => (
      <SkeletonBlock key={i} h={12} w={i === lines - 1 && lines > 1 ? "60%" : "100%"} />
    ))}
  </div>
);

export const SkeletonAvatar: React.FC<{ size?: number }> = ({ size = 40 }) => <SkeletonBlock circle w={size} h={size} className="shrink-0" />;

/** Page title + subtitle + an optional action button. */
export const HeaderSkeleton: React.FC<{ action?: boolean }> = ({ action = true }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6" aria-hidden="true">
    <div className="space-y-3 min-w-0 flex-1">
      <SkeletonBlock w={90} h={22} pill />
      <SkeletonBlock w="min(22rem, 70%)" h={34} />
      <SkeletonBlock w="min(30rem, 90%)" h={13} />
    </div>
    {action && <SkeletonBlock w={120} h={42} pill />}
  </div>
);

/** A generic card: title bar, text lines and an optional footer button. */
export const CardSkeleton: React.FC<{ lines?: number; footer?: boolean; className?: string }> = ({ lines = 3, footer = false, className = "" }) => (
  <div className={cx("sk-card", className)} aria-hidden="true">
    <div className="flex items-center gap-3 mb-4">
      <SkeletonAvatar size={40} />
      <div className="flex-1 space-y-2">
        <SkeletonBlock h={14} w="55%" />
        <SkeletonBlock h={10} w="35%" />
      </div>
    </div>
    <SkeletonText lines={lines} />
    {footer && <SkeletonBlock h={36} w={110} pill className="mt-4" />}
  </div>
);

/** A row of stat tiles (number + label + icon chip). */
export const StatCardsSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className={cx("grid gap-3 sk-stagger", count >= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 sm:grid-cols-3")} aria-hidden="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="sk-card !p-4">
        <div className="flex items-center justify-between">
          <SkeletonBlock w={36} h={36} className="!rounded-xl" />
          <SkeletonBlock w={40} h={10} />
        </div>
        <SkeletonBlock w={70} h={28} className="mt-4" />
        <SkeletonBlock w="60%" h={10} className="mt-2" />
      </div>
    ))}
  </div>
);

/** One table row (leading avatar chip optional). Use inside a <tbody>-less div table, or via TableSkeleton. */
export const TableRowSkeleton: React.FC<{ cols?: number; avatar?: boolean }> = ({ cols = 4, avatar = true }) => (
  <div className="flex items-center gap-4 px-4 py-3.5 border-t border-[var(--color-card-border)]" aria-hidden="true">
    {avatar && <SkeletonAvatar size={36} />}
    {Array.from({ length: cols }).map((_, i) => (
      <SkeletonBlock key={i} h={12} w={i === 0 ? "26%" : `${Math.max(10, 20 - i * 3)}%`} className={i === 0 ? "" : "hidden sm:block"} />
    ))}
    <SkeletonBlock w={64} h={26} pill className="ml-auto" />
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number; header?: boolean; avatar?: boolean }> = ({ rows = 6, cols = 4, header = true, avatar = true }) => (
  <div role="status" aria-label="Loading" className="sk-stagger">
    {header && (
      <div className="flex gap-4 px-4 pb-2" aria-hidden="true">
        {Array.from({ length: cols }).map((_, i) => (
          <SkeletonBlock key={i} h={10} w={`${i === 0 ? 18 : 12}%`} />
        ))}
      </div>
    )}
    {Array.from({ length: rows }).map((_, i) => (
      <TableRowSkeleton key={i} cols={cols} avatar={avatar} />
    ))}
    <span className="sr-only">Loading</span>
  </div>
);

/** List rows: avatar, two text lines and a trailing pill. */
export const ListSkeleton: React.FC<{ rows?: number; className?: string }> = ({ rows = 5, className = "" }) => (
  <div role="status" aria-label="Loading" className={cx("divide-y divide-[var(--color-card-border)] sk-stagger", className)}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 py-3.5" aria-hidden="true">
        <SkeletonAvatar size={42} />
        <div className="flex-1 space-y-2 min-w-0">
          <SkeletonBlock h={13} w={`${70 - (i % 3) * 12}%`} />
          <SkeletonBlock h={10} w={`${45 - (i % 2) * 10}%`} />
        </div>
        <SkeletonBlock w={60} h={24} pill />
      </div>
    ))}
    <span className="sr-only">Loading</span>
  </div>
);

/** A whole page: header, stat tiles and a content card (list or table). */
export const PageSkeleton: React.FC<{ variant?: "dashboard" | "list" | "table" | "cards" | "profile"; className?: string }> = ({ variant = "dashboard", className = "" }) => (
  <div className={cx("page", className)} role="status" aria-label="Loading">
    <HeaderSkeleton />
    {variant === "dashboard" && (
      <>
        <StatCardsSkeleton />
        <div className="sk-card mt-6">
          <SkeletonBlock w={160} h={20} className="mb-3" />
          <ListSkeleton rows={4} />
        </div>
      </>
    )}
    {variant === "list" && (
      <div className="sk-card">
        <ListSkeleton rows={6} />
      </div>
    )}
    {variant === "table" && (
      <div className="sk-card !px-2">
        <TableSkeleton rows={7} />
      </div>
    )}
    {variant === "cards" && (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 sk-stagger">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} footer />
        ))}
      </div>
    )}
    {variant === "profile" && (
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="sk-card flex flex-col items-center gap-3 py-8">
          <SkeletonAvatar size={96} />
          <SkeletonBlock h={18} w="50%" />
          <SkeletonBlock h={12} w="35%" />
          <SkeletonBlock h={28} w={100} pill />
        </div>
        <div className="sk-card lg:col-span-2 space-y-4">
          <SkeletonBlock h={18} w={140} />
          <SkeletonText lines={4} />
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonBlock key={i} h={52} />
            ))}
          </div>
        </div>
      </div>
    )}
    <span className="sr-only">Loading</span>
  </div>
);

/** Sandbox (editor + preview) shaped placeholder for the lazy-loaded route. */
export const SandboxSkeleton: React.FC = () => (
  <div className="min-h-screen p-3 sm:p-5 space-y-3" role="status" aria-label="Loading sandbox" style={{ background: "var(--color-surface)" }}>
    <div className="flex items-center gap-3">
      <SkeletonBlock w={36} h={36} className="!rounded-xl" />
      <SkeletonBlock w={140} h={18} />
      <SkeletonBlock w={52} h={20} pill />
      <div className="ml-auto flex gap-2">
        <SkeletonBlock w={90} h={36} pill />
        <SkeletonBlock w={90} h={36} pill />
      </div>
    </div>
    <div className="flex gap-2">
      {[0, 1, 2, 3].map((i) => (
        <SkeletonBlock key={i} w={84} h={32} pill />
      ))}
    </div>
    <div className="grid gap-3 lg:grid-cols-2" style={{ minHeight: "60vh" }}>
      <div className="sk-card !p-4 space-y-2">
        {Array.from({ length: 14 }).map((_, i) => (
          <SkeletonBlock key={i} h={12} w={`${30 + ((i * 37) % 60)}%`} />
        ))}
      </div>
      <div className="sk-card !p-4">
        <SkeletonBlock h="100%" className="min-h-[50vh]" />
      </div>
    </div>
    <span className="sr-only">Loading sandbox</span>
  </div>
);

/** Rank card / Ranks page shaped placeholder: rank pill, XP bar, ladder dots and badge tiles. */
export const RankSkeleton: React.FC<{ full?: boolean }> = ({ full = false }) => (
  <div className="rank-card" role="status" aria-label="Loading Ranks & Badges">
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <SkeletonAvatar size={full ? 72 : 52} />
        <div className="space-y-2">
          <SkeletonBlock h={16} w={150} />
          <SkeletonBlock h={11} w={110} />
        </div>
      </div>
      <SkeletonBlock w={130} h={30} pill />
    </div>
    <SkeletonBlock h={10} className="mt-6" pill />
    <div className="flex gap-2 mt-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <SkeletonBlock key={i} circle w={28} h={28} />
      ))}
    </div>
    <div className="badge-grid mt-6">
      {Array.from({ length: full ? 11 : 6 }).map((_, i) => (
        <SkeletonBlock key={i} h={88} className="!rounded-2xl" />
      ))}
    </div>
    <span className="sr-only">Loading</span>
  </div>
);

/** Whole signed-in shell (sidebar panel + page) shown while the session is restored. */
export const AppShellSkeleton: React.FC = () => (
  <div className="min-h-screen" style={{ background: "var(--app-canvas, var(--color-surface))" }} role="status" aria-label="Restoring your session">
    <div className="hidden lg:block fixed left-4 top-4 bottom-4 w-[16rem] rounded-[1.75rem] p-4 space-y-3" style={{ background: "var(--color-sidebar-bg)" }} aria-hidden="true">
      <div className="flex items-center gap-2.5">
        <SkeletonBlock w={36} h={36} className="!rounded-xl" />
        <SkeletonBlock w={100} h={14} />
      </div>
      <SkeletonBlock h={40} pill className="mt-2" />
      {Array.from({ length: 8 }).map((_, i) => (
        <SkeletonBlock key={i} h={38} pill />
      ))}
    </div>
    <main className="lg:ml-[17.5rem] pt-16 lg:pt-4 px-4 lg:pr-6">
      <PageSkeleton variant="dashboard" />
    </main>
    <span className="sr-only">Restoring your session</span>
  </div>
);
