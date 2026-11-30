import "./ranks.css";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Lock, RefreshCw, X, Zap } from "lucide-react";
import Tooltip from "../ui/Tooltip";
import RankPill from "./RankPill";
import { BADGE_VISUALS, FALLBACK_BADGE, STAT_LABELS, TIER_ICONS, tierTone } from "./rankVisuals";
import { fetchMyRank, fetchRankFor, type RankData, type RankRole } from "../../lib/identity";
import { PATHS } from "../../routes/paths";
import Avatar from "../ui/Avatar";
import useAuth from "../../hooks/useAuth";

/**
 * "Ranks & Badges" showcase: current rank pill, animated XP bar to the next rank, the full
 * ladder, and the role's badges (unlocked in full colour, locked as frosted silhouettes with a
 * tooltip saying how to unlock them). Everything comes from real activity on the API.
 *
 * Pass `subject` to show someone else's card (a parent viewing their child, an admin viewing
 * anyone); otherwise it shows the signed-in user's own. Renders nothing for admins.
 */
interface Props {
  subject?: { userType: RankRole; id: string; name?: string };
  /** Dashboard version: hides the stats row. */
  compact?: boolean;
  className?: string;
  /** When given, a × button hides the card (the page remembers it) and a "View all" link opens /app/ranks. */
  onClose?: () => void;
}

const RankShowcaseCard: React.FC<Props> = ({ subject, compact = false, className = "", onClose }) => {
  const [rank, setRank] = useState<RankData | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const reduce = useReducedMotion();
  const { displayName, email, user } = useAuth();

  const load = async () => {
    setFailed(false);
    try {
      setRank(subject ? await fetchRankFor(subject.userType, subject.id) : await fetchMyRank());
    } catch {
      setFailed(true);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject?.userType, subject?.id]);

  if (rank === null) return null; // roles without ranks (admins)

  if (failed) {
    return (
      <section className={`rank-card ${className}`}>
        <p className="text-sm text-[var(--color-muted)] flex items-center gap-2">
          Ranks & Badges couldn't load right now.
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 font-semibold text-[var(--color-text)] underline">
            <RefreshCw className="w-3.5 h-3.5" /> Try again
          </button>
        </p>
      </section>
    );
  }

  if (!rank) {
    return (
      <section className={`rank-card rank-tier-0 ${className}`} aria-busy="true" aria-label="Loading Ranks & Badges">
        <div className="rank-skeleton h-6 w-44" />
        <div className="rank-skeleton h-3 w-full mt-5" />
        <div className="flex gap-3 mt-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="rank-skeleton h-20 flex-1" />
          ))}
        </div>
      </section>
    );
  }

  const unlocked = rank.badges.filter((b) => b.unlocked).length;
  const pct = Math.round(rank.progress * 100);
  const LadderIcons = TIER_ICONS[rank.role];

  return (
    <section className={`rank-card rank-tier-${tierTone(rank.tier.index, rank.tiers.length)} ${className}`} aria-labelledby="rank-card-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {!subject && <Avatar self name={displayName} email={email} src={user?.avatarUrl || user?.profilePicture} size={52} className="ring-4 ring-[var(--color-card)] shadow-md" />}
          <div>
          <h2 id="rank-card-title" className="rank-card__title">
            {subject?.name ? `${subject.name}'s Ranks & Badges` : "Ranks & Badges"}
          </h2>
          <p className="rank-card__sub">
            Earned from real activity. {unlocked} of {rank.badges.length} badges unlocked.
          </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RankPill role={rank.role} tierIndex={rank.tier.index} name={rank.tier.name} size="lg" />
          {onClose && (
            <button type="button" onClick={onClose} className="rank-card__close" aria-label="Hide Ranks & Badges card" title="Hide (you can bring it back any time)">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* XP progress */}
      <div className="mt-5">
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
              "Top rank reached"
            )}
          </span>
        </div>
        <div
          className="rank-bar"
          role="progressbar"
          aria-label={rank.next ? `Progress to ${rank.next.name}` : "Top rank reached"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <motion.div
            className="rank-bar__fill"
            initial={{ width: reduce ? `${pct}%` : "0%" }}
            animate={{ width: `${Math.max(pct, 3)}%` }}
            transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          />
        </div>
      </div>

      {/* Rank ladder */}
      <ol className="rank-ladder mt-5" aria-label="Rank ladder">
        {rank.tiers.map((t, i) => {
          const Icon = LadderIcons[i];
          const done = i <= rank.tier.index;
          return (
            <React.Fragment key={t.name}>
              {i > 0 && <li aria-hidden="true" className={`rank-ladder__line ${i <= rank.tier.index ? "rank-ladder__line--done" : ""}`} />}
              <li className="list-none">
                <Tooltip label={`${t.name}${t.minXp ? ` · ${t.minXp.toLocaleString()} XP` : ""}${i === rank.tier.index ? " (you're here)" : ""}`}>
                  <span
                    tabIndex={0}
                    aria-label={`${t.name}${done ? ", reached" : ""}`}
                    className={`rank-ladder__step ${done ? "rank-ladder__step--done" : ""} ${i === rank.tier.index ? "rank-ladder__step--current" : ""}`}
                  >
                    <Icon className="w-3.5 h-3.5" strokeWidth={2.4} />
                  </span>
                </Tooltip>
              </li>
            </React.Fragment>
          );
        })}
      </ol>

      {/* Badges */}
      <div className="badge-grid mt-6" role="list" aria-label="Badges">
        {rank.badges.map((b, idx) => {
          const v = BADGE_VISUALS[b.id] || FALLBACK_BADGE;
          const Icon = v.icon;
          const tip = b.unlocked ? (
            <span>
              <strong>{b.name}</strong>: {b.description}
            </span>
          ) : (
            <span>
              <strong>Locked:</strong> {b.howTo} ({b.progress.current}/{b.progress.target})
            </span>
          );
          return (
            <Tooltip key={b.id} label={tip}>
              <motion.div
                role="listitem"
                tabIndex={0}
                aria-label={`${b.name}: ${b.unlocked ? `unlocked. ${b.description}` : `locked. ${b.howTo} Progress ${b.progress.current} of ${b.progress.target}.`}`}
                className={`badge-tile ${b.unlocked ? "" : "badge-tile--locked"}`}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.05 * idx }}
              >
                <span
                  className="badge-medal"
                  style={{ "--b1": v.from, "--b2": v.to, "--bg": v.glow } as React.CSSProperties}
                  aria-hidden="true"
                >
                  <Icon className="w-5 h-5" strokeWidth={2.3} />
                  {!b.unlocked && (
                    <span className="badge-lock">
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                </span>
                <span className="badge-tile__name">{b.name}</span>
                {b.unlocked ? (
                  <span className="badge-tile__meta">Unlocked</span>
                ) : (
                  <span className="badge-mini-bar" aria-hidden="true">
                    <span style={{ width: `${Math.round((b.progress.current / Math.max(1, b.progress.target)) * 100)}%` }} />
                  </span>
                )}
              </motion.div>
            </Tooltip>
          );
        })}
      </div>

      {!compact && (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-6">
          {STAT_LABELS[rank.role].map(([key, label, suffix]) => (
            <div key={key} className="rank-stat">
              <dd className="rank-stat__value">
                {Number(rank.stats[key] ?? 0).toLocaleString()}
                {suffix || ""}
              </dd>
              <dt className="rank-stat__label">{label}</dt>
            </div>
          ))}
        </dl>
      )}

      {!subject && (
        <p className="mt-4 text-xs text-[var(--color-muted)] flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to={PATHS.ranks} className="inline-flex items-center gap-1 font-semibold text-[var(--color-text)] underline underline-offset-2">
            View all ranks & badges <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          {rank.role !== "teacher" && (
            <Link to={`${PATHS.help}?article=ranks-and-badges`} className="font-semibold text-[var(--color-text)] underline underline-offset-2">
              How ranks work
            </Link>
          )}
        </p>
      )}
    </section>
  );
};

export default RankShowcaseCard;
