import "./ranks.css";
import React from "react";
import type { RankRole } from "../../lib/identity";
import { TIER_ICONS, tierTone } from "./rankVisuals";

/** Glassy rank pill: tier emblem + rank name, coloured by how far up the role's ladder it is. */
interface Props {
  role: RankRole;
  tierIndex: number;
  name: string;
  size?: "md" | "lg";
  className?: string;
}

const RankPill: React.FC<Props> = ({ role, tierIndex, name, size = "md", className = "" }) => {
  const icons = TIER_ICONS[role];
  const i = Math.max(0, Math.min(icons.length - 1, tierIndex));
  const Icon = icons[i];
  return (
    <span className={`rank-pill rank-tier-${tierTone(i, icons.length)} ${size === "lg" ? "rank-pill--lg" : ""} ${className}`} title={`Rank ${i + 1} of ${icons.length}: ${name}`}>
      <span className="rank-emblem" aria-hidden="true">
        <Icon className={size === "lg" ? "w-4 h-4" : "w-3.5 h-3.5"} strokeWidth={2.4} />
      </span>
      {name}
    </span>
  );
};

export default RankPill;
