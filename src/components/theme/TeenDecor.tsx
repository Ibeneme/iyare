import React from "react";
import { useMyAvatarState } from "../avatar/myAvatar";

/**
 * Teen Mode background decorations: a few big, flat sticker shapes (sparkle, blob, squiggle,
 * smiley note, dot) that drift slowly behind the page content. Purely decorative: no pointer
 * events, hidden from screen readers, fewer on small screens, still under reduced motion.
 */
type Item = { key: string; style: React.CSSProperties; desk?: boolean; svg: React.ReactNode };

const ITEMS: Item[] = [
  {
    key: "sparkle",
    style: { top: "5.5rem", right: "4%", width: 92, ["--dur" as string]: "13s", ["--rot" as string]: "8deg", ["--spin" as string]: "18deg", opacity: 0.85 },
    svg: <path d="M50 4 C54 38 62 46 96 50 C62 54 54 62 50 96 C46 62 38 54 4 50 C38 46 46 38 50 4Z" fill="#FFCC00" />,
  },
  {
    key: "blob",
    desk: true,
    style: { bottom: "6%", left: "calc(17.5rem + 2%)", width: 170, ["--dur" as string]: "18s", ["--rot" as string]: "-10deg", ["--dx" as string]: "10px", opacity: 0.5 },
    svg: <path d="M52 8 C78 6 96 26 92 52 C88 80 66 96 44 92 C18 88 4 70 8 46 C12 22 28 10 52 8Z" fill="#FFC6E6" />,
  },
  {
    key: "squiggle",
    desk: true,
    style: { top: "42%", right: "-1.5rem", width: 150, ["--dur" as string]: "16s", ["--rot" as string]: "-6deg", ["--dy" as string]: "18px", opacity: 0.55 },
    svg: <path d="M8 60 C22 30 38 30 46 52 C54 74 70 74 80 50 C86 36 92 32 96 34" fill="none" stroke="#00A3FF" strokeWidth="9" strokeLinecap="round" />,
  },
  {
    key: "note",
    desk: true,
    style: { bottom: "4%", right: "6%", width: 120, ["--dur" as string]: "15s", ["--rot" as string]: "-14deg", ["--delay" as string]: "-4s", opacity: 0.6 },
    svg: (
      <g>
        <rect x="10" y="10" width="80" height="80" rx="16" fill="#2FCB64" />
        <path d="M30 46 q6 -7 12 0 M58 46 q6 -7 12 0" stroke="#007F3D" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M30 60 Q50 78 70 60" stroke="#007F3D" strokeWidth="5" fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  {
    key: "dot",
    desk: true,
    style: { top: "18%", left: "calc(17.5rem + 30%)", width: 44, ["--dur" as string]: "11s", ["--dy" as string]: "-20px", ["--delay" as string]: "-2s", opacity: 0.55 },
    svg: <circle cx="50" cy="50" r="44" fill="#FF7300" />,
  },
];

const TeenDecor: React.FC = () => {
  const { teenActive } = useMyAvatarState();
  if (!teenActive) return null;
  return (
    <div className="teen-decor" aria-hidden="true">
      {ITEMS.map((it) => (
        <svg key={it.key} viewBox="0 0 100 100" className={`teen-decor__item ${it.desk ? "teen-decor__item--desk" : ""}`} style={it.style}>
          {it.svg}
        </svg>
      ))}
    </div>
  );
};

export default TeenDecor;
