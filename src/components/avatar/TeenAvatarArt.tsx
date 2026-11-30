import "./teen.css";
import React, { useId } from "react";
import { teenColor, type TeenAvatar } from "./teenModel";

/**
 * Teen Pack cartoon avatar: flat, bold sticker-style characters with line faces.
 * Animation is pure CSS on SVG groups (transform/opacity only, so it stays on the GPU):
 * the character floats, the eyes blink, the expression shifts now and then, and it bounces
 * on hover. `still` keeps it calm (e.g. picker thumbnails) until hovered.
 * Everything stops under prefers-reduced-motion (see teen.css).
 */

const INK = "#1B1B1B";

type Face = { x: number; y: number; s: number; rot?: number };

interface ShapeDef {
  /** Path/element(s) for the body, in a 100×100 box. */
  body: (fill: string) => React.ReactNode;
  /** Same outline, used as the clip for two-tone shading. */
  clip: React.ReactNode;
  face: Face;
  /** Extra parts drawn after the body (e.g. the pencil tip). */
  extra?: (c: ReturnType<typeof teenColor>) => React.ReactNode;
  /** Where corner badges sit. */
  badge: { x: number; y: number };
  sparkle: { x: number; y: number };
  top: number;
}

const BLOB = "M50 18 C71 16 85 31 83 52 C81 74 67 86 48 84 C27 82 15 69 17 49 C19 29 31 19 50 18Z";
const SPARKLE = "M50 12 C53 36 61 45 87 50 C61 55 53 64 50 88 C47 64 39 55 13 50 C39 45 47 36 50 12Z";

const SHAPES: Record<string, ShapeDef> = {
  blob: {
    body: (f) => <path d={BLOB} fill={f} />,
    clip: <path d={BLOB} />,
    face: { x: 50, y: 50, s: 1 },
    badge: { x: 80, y: 78 },
    sparkle: { x: 78, y: 22 },
    top: 18,
  },
  note: {
    body: (f) => <rect x="22" y="23" width="56" height="56" rx="10" fill={f} transform="rotate(-14 50 51)" />,
    clip: <rect x="22" y="23" width="56" height="56" rx="10" transform="rotate(-14 50 51)" />,
    face: { x: 50, y: 52, s: 0.95, rot: -14 },
    badge: { x: 81, y: 79 },
    sparkle: { x: 62, y: 20 },
    top: 20,
  },
  pill: {
    body: (f) => <rect x="14" y="31" width="72" height="42" rx="21" fill={f} transform="rotate(-6 50 52)" />,
    clip: <rect x="14" y="31" width="72" height="42" rx="21" transform="rotate(-6 50 52)" />,
    face: { x: 50, y: 52, s: 0.9, rot: -6 },
    badge: { x: 84, y: 70 },
    sparkle: { x: 80, y: 28 },
    top: 31,
  },
  sparkle: {
    body: (f) => <path d={SPARKLE} fill={f} strokeLinejoin="round" />,
    clip: <path d={SPARKLE} />,
    face: { x: 50, y: 51, s: 0.68 },
    badge: { x: 78, y: 78 },
    sparkle: { x: 80, y: 22 },
    top: 14,
  },
  pencil: {
    body: (f) => <rect x="29" y="10" width="42" height="46" rx="7" fill={f} transform="rotate(-9 50 46)" />,
    clip: <rect x="29" y="10" width="42" height="46" rx="7" transform="rotate(-9 50 46)" />,
    face: { x: 50, y: 32, s: 0.82, rot: -9 },
    extra: (c) => (
      <g transform="rotate(-9 50 46)">
        <path d="M29 55 L71 55 L58 82 L42 82Z" fill={c.id === "sun" ? "#FF9500" : "#FFCC00"} />
        <path d="M50 55 L71 55 L58 82 L50 82Z" fill="#000" opacity="0.08" />
        <path d="M42 82 L58 82 L54 90 Q50 92 46 90Z" fill="#0038E0" />
      </g>
    ),
    badge: { x: 78, y: 76 },
    sparkle: { x: 76, y: 14 },
    top: 10,
  },
  bubble: {
    body: (f) => (
      <g fill={f}>
        <rect x="14" y="22" width="72" height="48" rx="24" />
        <path d="M26 62 L42 66 L24 84Z" />
      </g>
    ),
    clip: (
      <>
        <rect x="14" y="22" width="72" height="48" rx="24" />
        <path d="M26 62 L42 66 L24 84Z" />
      </>
    ),
    face: { x: 52, y: 46, s: 0.92 },
    badge: { x: 84, y: 74 },
    sparkle: { x: 80, y: 20 },
    top: 22,
  },
  orb: {
    body: (f) => <circle cx="50" cy="52" r="31" fill={f} />,
    clip: <circle cx="50" cy="52" r="31" />,
    face: { x: 50, y: 52, s: 1 },
    badge: { x: 80, y: 80 },
    sparkle: { x: 78, y: 22 },
    top: 21,
  },
};

const Star: React.FC<{ x: number; y: number; r: number; fill: string; stroke?: string }> = ({ x, y, r, fill, stroke }) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.48 : r;
    return `${(x + Math.cos(a) * rr).toFixed(2)},${(y + Math.sin(a) * rr).toFixed(2)}`;
  }).join(" ");
  return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={stroke ? 1.2 : 0} strokeLinejoin="round" />;
};

const Eyes: React.FC<{ kind: string; line: string }> = ({ kind, line }) => {
  const sw = { stroke: line, strokeWidth: 2.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const eye = (x: number, which: "l" | "r") => {
    switch (kind) {
      case "happy":
        return <path d={`M${x - 4.2} -3 Q${x} -9 ${x + 4.2} -3`} {...sw} />;
      case "sleepy":
        return <path d={`M${x - 4.2} -6 Q${x} 0 ${x + 4.2} -6`} {...sw} />;
      case "squint":
        return which === "l" ? <path d={`M${x - 4} -9 L${x + 3} -5 L${x - 4} -1`} {...sw} /> : <path d={`M${x + 4} -9 L${x - 3} -5 L${x + 4} -1`} {...sw} />;
      case "wide":
        return (
          <g>
            <circle cx={x} cy={-5} r={5.4} fill="#fff" stroke={line} strokeWidth={1.8} />
            <circle cx={x + 1} cy={-4.4} r={2.5} fill={INK} />
          </g>
        );
      case "wink":
        return which === "l" ? <circle cx={x} cy={-5} r={2.8} fill={line} /> : <path d={`M${x - 4.2} -3 Q${x} -9 ${x + 4.2} -3`} {...sw} />;
      case "stars":
        return <Star x={x} y={-5} r={5} fill="#FFE14D" stroke={line} />;
      default:
        return <circle cx={x} cy={-5} r={2.8} fill={line} />;
    }
  };
  return (
    <>
      {eye(-9, "l")}
      {eye(9, "r")}
    </>
  );
};

const Brows: React.FC<{ kind: string; line: string }> = ({ kind, line }) => {
  const sw = { stroke: line, strokeWidth: 2.4, strokeLinecap: "round" as const, fill: "none" };
  switch (kind) {
    case "raised":
      return (
        <>
          <path d="M-14 -15 Q-9 -19 -4 -15" {...sw} />
          <path d="M4 -15 Q9 -19 14 -15" {...sw} />
        </>
      );
    case "determined":
      return (
        <>
          <path d="M-14 -16 L-4 -12.5" {...sw} />
          <path d="M14 -16 L4 -12.5" {...sw} />
        </>
      );
    case "worried":
      return (
        <>
          <path d="M-14 -12.5 L-4 -16" {...sw} />
          <path d="M14 -12.5 L4 -16" {...sw} />
        </>
      );
    default:
      return null;
  }
};

const Mouth: React.FC<{ kind: string; line: string }> = ({ kind, line }) => {
  const sw = { stroke: line, strokeWidth: 2.8, strokeLinecap: "round" as const, fill: "none" };
  switch (kind) {
    case "grin":
      return (
        <g>
          <path d="M-9 5 Q0 19 9 5Z" fill={line === "#FFFFFF" ? "#FFFFFF" : INK} />
          <ellipse cx="0" cy="11" rx="4" ry="2.3" fill="#FF6F91" />
        </g>
      );
    case "open":
      return <ellipse cx="0" cy="9" rx="3.4" ry="4.3" fill={line} />;
    case "flat":
      return <path d="M-4.5 9 L4.5 8" {...sw} />;
    case "tongue":
      return (
        <g>
          <path d="M3 10 q2.5 6 6 1" fill="#FF6F91" />
          <path d="M-9 6 Q0 15 9 6" {...sw} />
        </g>
      );
    case "smirk":
      return <path d="M-7 9 Q2 13 9 5" {...sw} />;
    default:
      return <path d="M-10 5 Q0 15 10 5" {...sw} />;
  }
};

const Pattern: React.FC<{ kind: string; shade: string; deep: string }> = ({ kind, shade, deep }) => {
  switch (kind) {
    case "swirls":
      return (
        <g fill="none" stroke={deep} strokeWidth="4.5" strokeLinecap="round" opacity="0.45">
          <path d="M-5 30 C15 10 35 5 30 -5" />
          <path d="M10 105 C30 70 70 60 60 30 C55 15 80 10 105 25" />
          <path d="M60 105 C70 85 95 85 105 70" />
        </g>
      );
    case "rays":
      return (
        <g>
          <rect x="-20" y="10" width="140" height="80" fill={shade} transform="rotate(-28 50 50)" />
          <rect x="5" y="5" width="90" height="90" rx="6" fill={deep} opacity="0.28" transform="rotate(16 50 50)" />
        </g>
      );
    case "dots":
      return (
        <g fill={deep} opacity="0.3">
          {Array.from({ length: 25 }, (_, i) => (
            <circle key={i} cx={10 + (i % 5) * 20 + (Math.floor(i / 5) % 2) * 10} cy={10 + Math.floor(i / 5) * 20} r="2.2" />
          ))}
        </g>
      );
    case "confetti":
      return (
        <g>
          <rect x="10" y="12" width="7" height="4" rx="2" fill="#FF6F91" transform="rotate(-25 13 14)" />
          <circle cx="86" cy="14" r="3" fill="#FFCC00" />
          <path d="M14 84 l6 -2 l-2 6Z" fill="#00A3FF" />
          <rect x="82" y="86" width="8" height="4" rx="2" fill="#2FCB64" transform="rotate(30 86 88)" />
          <circle cx="90" cy="48" r="2.4" fill="#fff" />
          <path d="M6 50 l5 0 l-2.5 5Z" fill="#fff" opacity="0.8" />
        </g>
      );
    default:
      return null;
  }
};

const Accent: React.FC<{ kind: string; def: ShapeDef; line: string }> = ({ kind, def, line }) => {
  const { badge, sparkle } = def;
  switch (kind) {
    case "sparkle":
      return (
        <g className="teen-av__twinkle">
          <path
            d={`M${sparkle.x} ${sparkle.y - 8} C${sparkle.x + 1.2} ${sparkle.y - 2} ${sparkle.x + 2} ${sparkle.y - 1.2} ${sparkle.x + 8} ${sparkle.y} C${sparkle.x + 2} ${sparkle.y + 1.2} ${sparkle.x + 1.2} ${sparkle.y + 2} ${sparkle.x} ${sparkle.y + 8} C${sparkle.x - 1.2} ${sparkle.y + 2} ${sparkle.x - 2} ${sparkle.y + 1.2} ${sparkle.x - 8} ${sparkle.y} C${sparkle.x - 2} ${sparkle.y - 1.2} ${sparkle.x - 1.2} ${sparkle.y - 2} ${sparkle.x} ${sparkle.y - 8}Z`}
            fill="#FFFFFF"
            stroke="#E7E2DA"
            strokeWidth="0.8"
          />
        </g>
      );
    case "check":
      return (
        <g className="teen-av__badge">
          <circle cx={badge.x + 1} cy={badge.y + 2} r="10.5" fill="#000" opacity="0.15" />
          <circle cx={badge.x} cy={badge.y} r="10.5" fill="#00A651" />
          <path d={`M${badge.x - 4.6} ${badge.y} l3.4 3.4 l6 -6.4`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "exclaim":
      return (
        <g className="teen-av__badge">
          <circle cx={badge.x + 1} cy={badge.y + 2} r="10.5" fill="#000" opacity="0.15" />
          <circle cx={badge.x} cy={badge.y} r="10.5" fill="#FF7300" />
          <rect x={badge.x - 1.9} y={badge.y - 7} width="3.8" height="8.6" rx="1.9" fill="#FFCC00" transform={`rotate(8 ${badge.x} ${badge.y})`} />
          <circle cx={badge.x + 0.8} cy={badge.y + 5} r="2" fill="#FFCC00" />
        </g>
      );
    case "tape":
      return <rect x="38" y={def.top - 5} width="24" height="9" rx="1.5" fill="#FFFFFF" opacity="0.75" transform={`rotate(-8 50 ${def.top})`} />;
    case "headphones":
      return (
        <g>
          <path d={`M26 ${def.top + 22} C26 ${def.top - 10} 74 ${def.top - 10} 74 ${def.top + 22}`} stroke={line === "#FFFFFF" ? "#1B1B1B" : "#1B1B1B"} strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x="18" y={def.top + 18} width="11" height="16" rx="5" fill="#1B1B1B" />
          <rect x="71" y={def.top + 18} width="11" height="16" rx="5" fill="#1B1B1B" />
          <rect x="20" y={def.top + 21} width="5" height="10" rx="2.5" fill="#FF6F91" />
          <rect x="75" y={def.top + 21} width="5" height="10" rx="2.5" fill="#FF6F91" />
        </g>
      );
    default:
      return null;
  }
};

interface Props {
  config: TeenAvatar;
  size?: number;
  title?: string;
  /** Calm until hovered (for grids of thumbnails). */
  still?: boolean;
  className?: string;
}

const TeenAvatarArt: React.FC<Props> = ({ config: c, size = 64, title, still = false, className = "" }) => {
  const raw = useId();
  const id = `ta${raw.replace(/[^a-zA-Z0-9]/g, "")}`;
  const def = SHAPES[c.shape] || SHAPES.blob;
  const body = teenColor(c.color);
  const bg = teenColor(c.bg);
  const line = c.lines === "white" ? "#FFFFFF" : c.lines === "tone" ? body.deep : INK;
  const altMouth = c.mouth === "grin" ? "open" : "grin";
  const f = def.face;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={title || "Cartoon avatar"}
      className={`teen-av ${still ? "teen-av--still" : ""} ${className}`}
    >
      <defs>
        <clipPath id={`${id}clip`}>{def.clip}</clipPath>
      </defs>
      <rect width="100" height="100" fill={bg.base} />
      <Pattern kind={c.pattern} shade={bg.shade} deep={bg.deep} />

      <g className="teen-av__float">
        <g className="teen-av__body">
          {/* soft drop shadow */}
          <g transform="translate(2.5 4)" opacity="0.22">
            {def.body(bg.deep)}
          </g>
          {def.extra?.(body)}
          {def.body(body.base)}
          {/* two-tone shading, like a folded sticker */}
          <g clipPath={`url(#${id}clip)`}>
            <path d="M0 0 L44 0 L36 100 L0 100Z" fill={body.shade} opacity="0.85" />
          </g>

          <g transform={`translate(${f.x} ${f.y}) rotate(${f.rot || 0}) scale(${f.s})`}>
            {c.accent === "blush" && (
              <g fill="#FF6F91" opacity="0.45">
                <ellipse cx="-15" cy="3" rx="4.5" ry="2.8" />
                <ellipse cx="15" cy="3" rx="4.5" ry="2.8" />
              </g>
            )}
            <g className="teen-av__eyes">
              <Eyes kind={c.eyes} line={line} />
            </g>
            <Brows kind={c.brows} line={line} />
            <g className="teen-av__mouth teen-av__mouth--base">
              <Mouth kind={c.mouth} line={line} />
            </g>
            <g className="teen-av__mouth teen-av__mouth--alt">
              <Mouth kind={altMouth} line={line} />
            </g>
          </g>
          <Accent kind={c.accent} def={def} line={line} />
        </g>
      </g>
    </svg>
  );
};

export default TeenAvatarArt;
