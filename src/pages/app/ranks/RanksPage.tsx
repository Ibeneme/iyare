import "../../../components/ranks/ranks.css";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Flame, Lock, RefreshCw, Zap } from "lucide-react";
import { RankSkeleton, SkeletonBlock } from "../../../components/ui/Skeleton";
import RankPill from "../../../components/ranks/RankPill";
import { BADGE_VISUALS, FALLBACK_BADGE, TIER_ICONS, tierTone } from "../../../components/ranks/rankVisuals";
import { fetchMyRank, type RankData } from "../../../lib/identity";
import { PATHS } from "../../../routes/paths";
import { getUserType } from "../../../utils/userType";

const pctOf = (cur: number, target: number) => Math.min(100, Math.round((cur / Math.max(1, target)) * 100));

/** Full "Ranks & Badges" page: current rank, XP, streak, the whole ladder, every badge and how XP works. */
const RanksPage: React.FC = () => {
  const [rank, setRank] = useState<RankData | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const reduce = useReducedMotion();

  const load = async () => {
    setFailed(false);
    try {
      setRank(await fetchMyRank());
    } catch {
      setFailed(true);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const header = (
    <div className="page-header">
      <div>
        <h1 className="page-title">Ranks &amp; Badges</h1>
        <p className="page-subtitle">Your XP, rank and badges, earned automatically from real activity.</p>
      </div>
    </div>
  );

  if (failed)
    return (
      <div className="page">
        {header}
        <div className="empty-state">
          <p>Ranks & Badges couldn't load right now.</p>
          <button type="button" className="btn-secondary mt-3" onClick={() => void load()}>
            <RefreshCw className="w-4 h-4" /> Try again
          </button>
        </div>
      </div>
    );

  if (rank === undefined)
    return (
      <div className="page">
        {header}
        <RankSkeleton full />
        <div className="sk-card mt-6">
          <SkeletonBlock h={20} w={160} className="mb-4" />
          <div className="grid gap-2.5 sm:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonBlock key={i} h={58} className="!rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );

  if (rank === null)
    return (
      <div className="page">
        {header}
        <div className="empty-state">
          <p>Ranks are for students, parents and teachers. {getUserType() === "admin" ? "Admins don't have a rank." : ""}</p>
        </div>
      </div>
    );

  const icons = TIER_ICONS[rank.role];
  const total = rank.tiers.length;
  const tone = (i: number) => tierTone(i, total);
  const pct = Math.round(rank.progress * 100);
  const CurIcon = icons[rank.tier.index];
  const unlocked = rank.badges.filter((b) => b.unlocked);
  const locked = rank.badges.filter((b) => !b.unlocked);
  const streak = Number(rank.stats.currentStreak ?? 0);

  return (
    <div className="page">
      {header}

      {/* Hero */}
      <section className={`rank-card rank-tier-${tone(rank.tier.index)}`} aria-labelledby="rank-hero-title">
        <div className="flex flex-wrap items-center gap-5">
          <span className="rank-emblem rank-emblem--hero" aria-hidden="true">
            <CurIcon className="w-10 h-10" strokeWidth={2.2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Rank {rank.tier.index + 1} of {total}
            </p>
            <h2 id="rank-hero-title" className="rank-card__title text-2xl">
              {rank.tier.name}
            </h2>
            <div className="flex flex-wrap gap-2 mt-2">
              <RankPill role={rank.role} tierIndex={rank.tier.index} name={`${rank.xp.toLocaleString()} XP`} />
              <span className="pill pill--yellow inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" /> {streak}-day streak
              </span>
              <span className="pill inline-flex items-center gap-1">
                {unlocked.length}/{rank.badges.length} badges
              </span>
            </div>
          </div>
        </div>
        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-3 mb-2 text-sm">
            <span className="rank-xp inline-flex items-center gap-1">
              <Zap className="w-4 h-4" aria-hidden="true" /> {rank.xp.toLocaleString()} XP
            </span>
            <span className="text-[var(--color-muted)] text-xs sm:text-sm">
              {rank.next ? (
                <>
                  <strong className="text-[var(--color-text)]">{rank.next.xpToGo.toLocaleString()} XP</strong> to {rank.next.name}
                </>
              ) : (
                "Top rank reached. Legendary!"
              )}
            </span>
          </div>
          <div className="rank-bar" role="progressbar" aria-label={rank.next ? `Progress to ${rank.next.name}` : "Top rank reached"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <motion.div
              className="rank-bar__fill"
              initial={{ width: reduce ? `${pct}%` : "0%" }}
              animate={{ width: `${Math.max(pct, 3)}%` }}
              transition={{ duration: reduce ? 0 : 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
            />
          </div>
        </div>
      </section>

      {/* Ladder */}
      <section className="panel mt-6" aria-labelledby="ladder-title">
        <h2 id="ladder-title" className="section-title">
          The rank ladder
        </h2>
        <ol className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {rank.tiers.map((t, i) => {
            const Icon = icons[i];
            const state = i < rank.tier.index ? "done" : i === rank.tier.index ? "current" : "next";
            const toGo = Math.max(0, t.minXp - rank.xp);
            return (
              <li
                key={t.name}
                className={`rank-tier-${tone(i)} flex items-center gap-3 rounded-2xl border p-3 ${
                  state === "current" ? "border-[var(--color-text)] bg-[var(--color-surface)]" : "border-[var(--color-card-border)]"
                } ${state === "next" ? "opacity-70" : ""}`}
                aria-current={state === "current" ? "step" : undefined}
              >
                <span className={`rank-ladder__step ${state !== "next" ? "rank-ladder__step--done" : ""} ${state === "current" ? "rank-ladder__step--current" : ""}`} style={{ width: "2.4rem", height: "2.4rem" }} aria-hidden="true">
                  {state === "done" ? <Check className="w-4 h-4" strokeWidth={3} /> : state === "next" ? <Lock className="w-4 h-4" /> : <Icon className="w-4 h-4" strokeWidth={2.4} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--color-text)] truncate">
                    {i + 1}. {t.name}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    {t.minXp.toLocaleString()} XP
                    {state === "done" && " · unlocked"}
                    {state === "current" && " · you're here"}
                    {state === "next" && ` · ${toGo.toLocaleString()} XP to go`}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Badges */}
      <section className="panel mt-6" aria-labelledby="badges-title">
        <h2 id="badges-title" className="section-title">
          Badges <span className="text-[var(--color-muted)] font-normal text-sm">({unlocked.length} of {rank.badges.length} unlocked)</span>
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...unlocked, ...locked].map((b, idx) => {
            const v = BADGE_VISUALS[b.id] || FALLBACK_BADGE;
            const Icon = v.icon;
            const p = b.unlocked ? 100 : pctOf(b.progress.current, b.progress.target);
            return (
              <motion.li
                key={b.id}
                className={`flex gap-3 rounded-2xl border border-[var(--color-card-border)] p-3 ${b.unlocked ? "" : "badge-tile--locked"}`}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(0.03 * idx, 0.5) }}
              >
                <span className="badge-medal shrink-0" style={{ "--b1": v.from, "--b2": v.to, "--bg": v.glow } as React.CSSProperties} aria-hidden="true">
                  <Icon className="w-5 h-5" strokeWidth={2.3} />
                  {!b.unlocked && (
                    <span className="badge-lock">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--color-text)]">{b.name}</p>
                  <p className="text-xs text-[var(--color-muted)]">{b.unlocked ? b.description : b.howTo}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="badge-mini-bar flex-1" role="progressbar" aria-label={`${b.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
                      <span style={{ width: `${p}%` }} />
                    </span>
                    <span className="text-[0.7rem] font-semibold tabular-nums text-[var(--color-muted)]">
                      {b.unlocked ? "Unlocked" : `${b.progress.current}/${b.progress.target}`}
                    </span>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </section>

      {/* How it works */}
      <section className="panel mt-6" aria-labelledby="how-title">
        <h2 id="how-title" className="section-title">
          How XP &amp; Ranks work
        </h2>
        <p className="text-sm text-[var(--color-muted)] mt-2">
          Everything is counted automatically from what you really do, so there's nothing to claim. New activity can take up to a minute to appear. Your rank rises when your total XP passes the next milestone.
        </p>
        {rank.xpRules && rank.xpRules.length > 0 && (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {rank.xpRules.map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-surface)] px-3 py-2 text-sm">
                <span>{r.label}</span>
                <span className="font-bold text-[var(--color-text)] tabular-nums">+{r.xp} XP</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-[var(--color-muted)] mt-4">
          Unlocking a badge also earns bonus XP.{" "}
          {rank.role !== "teacher" && (
            <Link to={`${PATHS.help}?article=ranks-and-badges`} className="font-semibold text-[var(--color-text)] underline underline-offset-2">
              More in Help
            </Link>
          )}
        </p>
      </section>
    </div>
  );
};

export default RanksPage;
