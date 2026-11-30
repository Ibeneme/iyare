import React, { useId } from "react";
import {
  BACKGROUNDS,
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
  type AvatarConfig,
} from "./avatarModel";

/**
 * Draws an avatar from its traits as a single SVG (no images, no network). 100×100 viewBox,
 * scales to any size. Layer order: background, back hair, body & outfit, neck, ears, head,
 * face, facial hair, front hair, glasses, headwear, accessories.
 */

const INK = "#1d2414";

type Geo = { cx: number; cy: number; rx: number; ry: number; eyeY: number; eyeR: number; eyeDX: number; top: number; chin: number; sy: number; bodyW: number };

const geometry = (age: AvatarConfig["age"]): Geo => {
  const g =
    age === "kid"
      ? { cx: 50, cy: 47, rx: 19.5, ry: 19.5, eyeY: 48.5, eyeR: 3.1, eyeDX: 7.2, sy: 84, bodyW: 29 }
      : age === "teen"
        ? { cx: 50, cy: 45, rx: 18.2, ry: 20.8, eyeY: 46.5, eyeR: 2.6, eyeDX: 7, sy: 81, bodyW: 32 }
        : { cx: 50, cy: 44, rx: 18, ry: 22, eyeY: 45.5, eyeR: 2.2, eyeDX: 7, sy: 80, bodyW: 35 };
  return { ...g, top: g.cy - g.ry, chin: g.cy + g.ry };
};

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amt)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
};

/** Crescent of hair over the forehead; `d` = how far down the hairline comes. */
const capPath = (g: Geo, d: number, lift = 6) =>
  `M${g.cx - g.rx - 1} ${g.cy - 1} C${g.cx - g.rx - 2} ${g.top - lift} ${g.cx + g.rx + 2} ${g.top - lift} ${g.cx + g.rx + 1} ${g.cy - 1} ` +
  `C${g.cx + g.rx - 3} ${g.top + d} ${g.cx - g.rx + 3} ${g.top + d} ${g.cx - g.rx - 1} ${g.cy - 1}Z`;

const BackHair: React.FC<{ c: AvatarConfig; g: Geo; hair: string }> = ({ c, g, hair }) => {
  const { cx, cy, rx, top } = g;
  switch (c.hair) {
    case "afro":
      return <circle cx={cx} cy={cy - g.ry * 0.35} r={rx + 10} fill={hair} />;
    case "puffs":
      return (
        <>
          <circle cx={cx - rx - 3} cy={top + 5} r={10.5} fill={hair} />
          <circle cx={cx + rx + 3} cy={top + 5} r={10.5} fill={hair} />
        </>
      );
    case "curls":
      return <ellipse cx={cx} cy={cy - 4} rx={rx + 6} ry={g.ry + 3} fill={hair} />;
    case "long":
      return <path d={`M${cx - rx - 4} ${cy - 6} C${cx - rx - 8} ${cy + 30} ${cx - rx - 2} ${96} ${cx - rx + 6} ${96} L${cx + rx - 6} 96 C${cx + rx + 2} 96 ${cx + rx + 8} ${cy + 30} ${cx + rx + 4} ${cy - 6}Z`} fill={hair} />;
    case "straight":
      return c.base === "female" ? (
        <path d={`M${cx - rx - 3} ${cy - 6} L${cx - rx - 4} ${cy + 22} L${cx + rx + 4} ${cy + 22} L${cx + rx + 3} ${cy - 6}Z`} fill={hair} />
      ) : null;
    case "wavy":
      return c.base === "female" ? (
        <path d={`M${cx - rx - 3} ${cy - 6} q-5 10 0 18 q-5 9 2 16 L${cx + rx + 1} ${cy + 28} q7 -7 2 -16 q5 -8 0 -18Z`} fill={hair} />
      ) : null;
    case "bob":
      return <path d={`M${cx - rx - 4} ${cy - 4} C${cx - rx - 5} ${cy + 16} ${cx - rx + 2} ${cy + 17} ${cx} ${cy + 17} C${cx + rx - 2} ${cy + 17} ${cx + rx + 5} ${cy + 16} ${cx + rx + 4} ${cy - 4}Z`} fill={hair} />;
    case "ponytail":
      return <path d={`M${cx + rx - 2} ${top + 8} C${cx + rx + 14} ${top + 2} ${cx + rx + 16} ${cy + 18} ${cx + rx + 6} ${cy + 26} C${cx + rx + 8} ${cy + 12} ${cx + rx + 2} ${top + 16} ${cx + rx - 4} ${top + 14}Z`} fill={hair} />;
    case "bun":
      return <circle cx={cx} cy={top - 5} r={8.5} fill={hair} />;
    case "braids":
    case "locs": {
      const w = c.hair === "locs" ? 4.6 : 3.6;
      const len = c.hair === "locs" ? cy + 32 : cy + 38;
      const xs = [-rx - 2, -rx + 2.5, -rx + 7, rx - 7, rx - 2.5, rx + 2];
      return (
        <g fill={hair}>
          {xs.map((dx, i) => (
            <rect key={i} x={cx + dx - w / 2} y={cy - 8} width={w} height={len - cy + 8 - (i % 2) * 4} rx={w / 2} />
          ))}
          {c.hair === "braids" &&
            xs.map((dx, i) => <circle key={`b${i}`} cx={cx + dx} cy={len - (i % 2) * 4} r={w / 2 + 0.8} fill={shade(hair, 35)} />)}
        </g>
      );
    }
    default:
      return null;
  }
};

const FrontHair: React.FC<{ c: AvatarConfig; g: Geo; hair: string }> = ({ c, g, hair }) => {
  const { cx, cy, rx, top } = g;
  const dark = shade(hair, -25);
  switch (c.hair) {
    case "bald":
      return <ellipse cx={cx - 5} cy={top + 6} rx={6} ry={3} fill="#fff" opacity={0.22} />;
    case "buzz":
      return <path d={capPath(g, 5, 4)} fill={hair} opacity={0.8} />;
    case "fade":
      return (
        <>
          <path d={capPath(g, 4, 3)} fill={hair} opacity={0.45} />
          <path d={`M${cx - rx + 2} ${top + 9} C${cx - rx + 2} ${top - 6} ${cx + rx - 2} ${top - 6} ${cx + rx - 2} ${top + 9} C${cx + 6} ${top + 5} ${cx - 6} ${top + 5} ${cx - rx + 2} ${top + 9}Z`} fill={hair} />
        </>
      );
    case "side_part":
      return (
        <>
          <path d={capPath(g, 9, 5)} fill={hair} />
          <path d={`M${cx - 6} ${top - 1} C${cx - 2} ${top + 6} ${cx + 10} ${top + 8} ${cx + rx} ${top + 12}`} stroke={dark} strokeWidth={1.4} fill="none" />
        </>
      );
    case "afro":
    case "curls": {
      const n = 11;
      return (
        <g fill={hair}>
          {Array.from({ length: n }, (_, i) => {
            const a = Math.PI * (1.05 + (0.9 * i) / (n - 1));
            return <circle key={i} cx={cx + Math.cos(a) * (rx - 1)} cy={cy - 3 + Math.sin(a) * (g.ry - 2)} r={c.hair === "afro" ? 6.5 : 5.2} />;
          })}
        </g>
      );
    }
    case "puffs":
      return <path d={capPath(g, 7, 3)} fill={hair} />;
    case "cornrows":
      return (
        <>
          <path d={capPath(g, 6, 3)} fill={hair} />
          {[-10, -5, 0, 5, 10].map((dx) => (
            <path key={dx} d={`M${cx + dx} ${top + 7} Q${cx + dx * 1.3} ${top - 1} ${cx + dx * 0.6} ${top - 4}`} stroke={dark} strokeWidth={1.2} fill="none" />
          ))}
        </>
      );
    case "braids":
    case "locs":
      return (
        <>
          <path d={capPath(g, 8, 4)} fill={hair} />
          {[-8, 0, 8].map((dx) => (
            <path key={dx} d={`M${cx + dx} ${top - 2} L${cx + dx * 1.2} ${top + 9}`} stroke={dark} strokeWidth={1.1} />
          ))}
        </>
      );
    case "mohawk":
      return (
        <>
          <path d={capPath(g, 4, 2)} fill={hair} opacity={0.35} />
          <rect x={cx - 4.5} y={top - 10} width={9} height={20} rx={4.5} fill={hair} />
        </>
      );
    case "wavy":
      return (
        <path
          d={`M${cx - rx - 2} ${cy + 2} C${cx - rx - 4} ${top - 6} ${cx + rx + 4} ${top - 6} ${cx + rx + 2} ${cy + 2} q-3 -5 -2 -10 C${cx + 8} ${top + 12} ${cx - 2} ${top + 4} ${cx - 6} ${top + 9} C${cx - 12} ${top + 12} ${cx - rx + 2} ${top + 10} ${cx - rx + 0.5} ${cy - 8} q-1 5 -2.5 10Z`}
          fill={hair}
        />
      );
    case "straight":
    case "long":
      return <path d={`M${cx - rx - 1.5} ${cy + 2} C${cx - rx - 3} ${top - 6} ${cx + rx + 3} ${top - 6} ${cx + rx + 1.5} ${cy + 2} L${cx + rx - 1} ${top + 10} L${cx - 2} ${top + 13} L${cx - rx + 1} ${top + 10}Z`} fill={hair} />;
    case "bob":
      return <path d={`M${cx - rx - 2} ${cy + 4} C${cx - rx - 3} ${top - 6} ${cx + rx + 3} ${top - 6} ${cx + rx + 2} ${cy + 4} L${cx + rx - 2} ${top + 13} L${cx - rx + 2} ${top + 13}Z`} fill={hair} />;
    case "ponytail":
    case "bun":
      return (
        <>
          <path d={capPath(g, 8, 5)} fill={hair} />
          {c.hair === "ponytail" && <rect x={cx + rx - 4} y={top + 8} width={4} height={6} rx={1.5} fill={dark} transform={`rotate(-25 ${cx + rx - 2} ${top + 11})`} />}
        </>
      );
    default:
      return null;
  }
};

const FacialHair: React.FC<{ c: AvatarConfig; g: Geo; hair: string }> = ({ c, g, hair }) => {
  if (c.facialHair === "none" || c.age === "kid" || c.age === "teen") return null;
  const { cx, cy, rx, chin } = g;
  const mouthY = cy + g.ry * 0.5;
  const mustache = <path d={`M${cx - 7} ${mouthY - 1.5} C${cx - 4} ${mouthY - 5} ${cx - 1} ${mouthY - 4} ${cx} ${mouthY - 3} C${cx + 1} ${mouthY - 4} ${cx + 4} ${mouthY - 5} ${cx + 7} ${mouthY - 1.5} C${cx + 3} ${mouthY - 2.5} ${cx - 3} ${mouthY - 2.5} ${cx - 7} ${mouthY - 1.5}Z`} fill={hair} />;
  switch (c.facialHair) {
    case "stubble":
      return <path d={`M${cx - rx + 2} ${cy + 3} Q${cx - rx + 4} ${chin + 1} ${cx} ${chin + 1} Q${cx + rx - 4} ${chin + 1} ${cx + rx - 2} ${cy + 3} Q${cx} ${cy + 14} ${cx - rx + 2} ${cy + 3}Z`} fill={hair} opacity={0.28} />;
    case "mustache":
      return mustache;
    case "goatee":
      return (
        <>
          {mustache}
          <path d={`M${cx - 5} ${mouthY + 3} Q${cx} ${chin + 4} ${cx + 5} ${mouthY + 3} Q${cx} ${mouthY + 6} ${cx - 5} ${mouthY + 3}Z`} fill={hair} />
        </>
      );
    case "short_beard":
    case "full_beard": {
      const drop = c.facialHair === "full_beard" ? 7 : 2;
      return (
        <>
          <path d={`M${cx - rx + 0.5} ${cy - 1} Q${cx - rx + 1} ${chin + drop} ${cx} ${chin + drop + 1} Q${cx + rx - 1} ${chin + drop} ${cx + rx - 0.5} ${cy - 1} L${cx + rx - 4} ${cy + 3} Q${cx} ${mouthY + 4} ${cx - rx + 4} ${cy + 3}Z`} fill={hair} />
          {mustache}
        </>
      );
    }
    default:
      return null;
  }
};

const Glasses: React.FC<{ c: AvatarConfig; g: Geo }> = ({ c, g }) => {
  if (c.glasses === "none") return null;
  const { cx, eyeY, eyeDX } = g;
  const l = cx - eyeDX;
  const r = cx + eyeDX;
  const arms = <path d={`M${l - 5.5} ${eyeY - 1} L${cx - g.rx} ${eyeY - 2} M${r + 5.5} ${eyeY - 1} L${cx + g.rx} ${eyeY - 2}`} stroke={INK} strokeWidth={1.3} />;
  if (c.glasses === "sunglasses") {
    return (
      <g>
        {arms}
        <rect x={l - 6} y={eyeY - 4} width={12} height={8} rx={3} fill="#1b1f2a" />
        <rect x={r - 6} y={eyeY - 4} width={12} height={8} rx={3} fill="#1b1f2a" />
        <path d={`M${l + 6} ${eyeY - 1} Q${cx} ${eyeY - 3} ${r - 6} ${eyeY - 1}`} stroke="#1b1f2a" strokeWidth={1.6} fill="none" />
        <path d={`M${l - 3} ${eyeY - 2} l3 -1 M${r - 3} ${eyeY - 2} l3 -1`} stroke="#fff" strokeWidth={1} opacity={0.6} />
      </g>
    );
  }
  return (
    <g fill="rgba(255,255,255,0.18)" stroke={INK} strokeWidth={1.5}>
      {arms}
      {c.glasses === "round" ? (
        <>
          <circle cx={l} cy={eyeY} r={5.3} />
          <circle cx={r} cy={eyeY} r={5.3} />
        </>
      ) : (
        <>
          <rect x={l - 5.8} y={eyeY - 4.2} width={11.6} height={8.4} rx={2} />
          <rect x={r - 5.8} y={eyeY - 4.2} width={11.6} height={8.4} rx={2} />
        </>
      )}
      <path d={`M${l + 5.3} ${eyeY - 0.5} Q${cx} ${eyeY - 2.5} ${r - 5.3} ${eyeY - 0.5}`} fill="none" />
    </g>
  );
};

const Headwear: React.FC<{ c: AvatarConfig; g: Geo; color: string }> = ({ c, g, color }) => {
  const { cx, rx, top } = g;
  const dark = shade(color, -30);
  switch (c.headwear) {
    case "cap":
      return (
        <g>
          <path d={`M${cx - rx - 1} ${top + 11} C${cx - rx - 1} ${top - 9} ${cx + rx + 1} ${top - 9} ${cx + rx + 1} ${top + 11}Z`} fill={color} />
          <ellipse cx={cx - 3} cy={top + 11} rx={rx + 7} ry={3.2} fill={dark} />
          <circle cx={cx} cy={top - 3.5} r={1.6} fill={dark} />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d={`M${cx - rx - 1.5} ${top + 10} C${cx - rx - 2} ${top - 12} ${cx + rx + 2} ${top - 12} ${cx + rx + 1.5} ${top + 10}Z`} fill={color} />
          <rect x={cx - rx - 2.5} y={top + 6} width={2 * rx + 5} height={6} rx={3} fill={dark} />
          <circle cx={cx} cy={top - 8} r={4} fill={dark} />
        </g>
      );
    case "headband":
      return <path d={`M${cx - rx} ${top + 9} C${cx - rx + 4} ${top - 2} ${cx + rx - 4} ${top - 2} ${cx + rx} ${top + 9}`} stroke={color} strokeWidth={3.6} fill="none" strokeLinecap="round" />;
    case "headwrap":
      return (
        <g>
          <path d={`M${cx - rx - 4} ${top + 12} C${cx - rx - 10} ${top - 14} ${cx + rx + 10} ${top - 16} ${cx + rx + 4} ${top + 12} C${cx + 8} ${top + 5} ${cx - 8} ${top + 5} ${cx - rx - 4} ${top + 12}Z`} fill={color} />
          <path d={`M${cx - rx + 2} ${top + 2} C${cx - 6} ${top - 10} ${cx + 8} ${top - 12} ${cx + rx + 2} ${top - 2} M${cx - rx + 6} ${top + 7} C${cx - 2} ${top - 2} ${cx + 10} ${top - 4} ${cx + rx - 1} ${top + 5}`} stroke={dark} strokeWidth={1.3} fill="none" />
          <path d={`M${cx + rx - 2} ${top - 6} q9 -6 6 6 q-4 -2 -6 -6Z`} fill={dark} />
        </g>
      );
    case "grad_cap":
      return (
        <g>
          <path d={`M${cx - rx + 2} ${top + 6} L${cx + rx - 2} ${top + 6} L${cx + rx - 3} ${top - 1} L${cx - rx + 3} ${top - 1}Z`} fill="#22262b" />
          <path d={`M${cx - rx - 8} ${top - 2} L${cx} ${top - 9} L${cx + rx + 8} ${top - 2} L${cx} ${top + 4}Z`} fill="#2d3238" />
          <path d={`M${cx} ${top - 2.5} L${cx + rx + 4} ${top} L${cx + rx + 4} ${top + 10}`} stroke="#f6c915" strokeWidth={1.3} fill="none" />
          <circle cx={cx + rx + 4} cy={top + 11} r={1.8} fill="#f6c915" />
        </g>
      );
    default:
      return null;
  }
};

const Star: React.FC<{ x: number; y: number; r: number; fill: string }> = ({ x, y, r, fill }) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`;
  }).join(" ");
  return <polygon points={pts} fill={fill} />;
};

const Accessory: React.FC<{ c: AvatarConfig; g: Geo; outfit: string }> = ({ c, g, outfit }) => {
  const { cx, rx, top, eyeY } = g;
  switch (c.accessory) {
    case "headphones":
      return (
        <g>
          <path d={`M${cx - rx - 1} ${eyeY + 1} C${cx - rx - 3} ${top - 10} ${cx + rx + 3} ${top - 10} ${cx + rx + 1} ${eyeY + 1}`} stroke="#2a2f36" strokeWidth={3.2} fill="none" />
          <rect x={cx - rx - 5} y={eyeY - 3} width={7} height={11} rx={3} fill={outfit} stroke="#2a2f36" strokeWidth={1.2} />
          <rect x={cx + rx - 2} y={eyeY - 3} width={7} height={11} rx={3} fill={outfit} stroke="#2a2f36" strokeWidth={1.2} />
        </g>
      );
    case "earrings":
      return (
        <g fill="#e2b33c" stroke="#b8891c" strokeWidth={0.6}>
          <circle cx={cx - rx} cy={eyeY + 6} r={1.8} />
          <circle cx={cx + rx} cy={eyeY + 6} r={1.8} />
        </g>
      );
    case "bow":
      return (
        <g transform={`translate(${cx + rx - 4} ${top + 2}) rotate(15)`}>
          <path d="M0 0 L-7 -4 L-7 4Z M0 0 L7 -4 L7 4Z" fill="#e85d8f" />
          <circle r={2} fill="#c9406f" />
        </g>
      );
    case "star_clips":
      return (
        <>
          <Star x={cx - rx + 4} y={top + 6} r={3.6} fill="#f6c915" />
          <Star x={cx - rx + 9} y={top + 3} r={2.6} fill="#ff8fb8" />
        </>
      );
    case "freckles":
      return (
        <g fill="#a0643c" opacity={0.55}>
          {[-9, -7, -10.5, 7, 9, 10.5].map((dx, i) => (
            <circle key={i} cx={cx + dx} cy={eyeY + 6 + (i % 3) * 1.4} r={0.65} />
          ))}
        </g>
      );
    case "pen":
      return (
        <g transform={`translate(${cx + rx + 1} ${eyeY - 4}) rotate(35)`}>
          <rect x={-1.2} y={-9} width={2.4} height={14} rx={1} fill="#2f5fd0" />
          <path d="M-1.2 5 L0 8 L1.2 5Z" fill="#f2d3a0" />
        </g>
      );
    default:
      return null;
  }
};

const Outfit: React.FC<{ c: AvatarConfig; g: Geo; color: string; skin: string }> = ({ c, g, color, skin }) => {
  const { cx, sy, bodyW } = g;
  const body = `M${cx - bodyW} 101 C${cx - bodyW} ${sy + 2} ${cx - 15} ${sy - 4} ${cx} ${sy - 4} C${cx + 15} ${sy - 4} ${cx + bodyW} ${sy + 2} ${cx + bodyW} 101Z`;
  const dark = shade(color, -28);
  const light = shade(color, 40);
  const neckline = <path d={`M${cx - 6} ${sy - 4} Q${cx} ${sy + 3} ${cx + 6} ${sy - 4}Z`} fill={skin} />;
  switch (c.outfit) {
    case "hoodie":
      return (
        <g>
          <path d={`M${cx - 13} ${sy - 1} C${cx - 14} ${sy - 9} ${cx + 14} ${sy - 9} ${cx + 13} ${sy - 1}Z`} fill={dark} />
          <path d={body} fill={color} />
          {neckline}
          <path d={`M${cx - 3} ${sy} v9 M${cx + 3} ${sy} v9`} stroke={light} strokeWidth={1.3} strokeLinecap="round" />
          <path d={`M${cx - 10} 96 h20`} stroke={dark} strokeWidth={1.4} />
        </g>
      );
    case "uniform":
      return (
        <g>
          <path d={body} fill={color} />
          <path d={`M${cx - 7} ${sy - 4} L${cx} ${sy + 5} L${cx + 7} ${sy - 4} L${cx + 4} ${sy - 4} L${cx} ${sy + 1} L${cx - 4} ${sy - 4}Z`} fill="#fff" />
          {neckline}
          <circle cx={cx - 13} cy={sy + 8} r={3.2} fill="#f6c915" stroke={dark} strokeWidth={0.8} />
        </g>
      );
    case "shirt_tie":
      return (
        <g>
          <path d={body} fill={light} />
          <path d={`M${cx - 7} ${sy - 4} L${cx - 2} ${sy + 4} L${cx - 9} ${sy + 2}Z M${cx + 7} ${sy - 4} L${cx + 2} ${sy + 4} L${cx + 9} ${sy + 2}Z`} fill="#fff" />
          {neckline}
          <path d={`M${cx - 2} ${sy - 1} L${cx + 2} ${sy - 1} L${cx + 3} ${sy + 16} L${cx} ${sy + 19} L${cx - 3} ${sy + 16}Z`} fill={color} />
        </g>
      );
    case "blazer":
      return (
        <g>
          <path d={body} fill={color} />
          <path d={`M${cx - 8} ${sy - 4} L${cx} ${sy + 14} L${cx + 8} ${sy - 4}Z`} fill="#f4f1e8" />
          {neckline}
          <path d={`M${cx - 8} ${sy - 4} L${cx - 3} ${sy + 10} L${cx - 9} ${sy + 4}Z M${cx + 8} ${sy - 4} L${cx + 3} ${sy + 10} L${cx + 9} ${sy + 4}Z`} fill={dark} />
          <circle cx={cx + 1} cy={sy + 17} r={1} fill={dark} />
        </g>
      );
    case "sweater":
      return (
        <g>
          <path d={body} fill={color} />
          <path d={`M${cx - 8} ${sy - 4} Q${cx} ${sy + 5} ${cx + 8} ${sy - 4}`} stroke={dark} strokeWidth={3} fill="none" />
          {neckline}
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${cx - 20 + i * 2} ${sy + 9 + i * 4} h${40 - i * 4}`} stroke={dark} strokeWidth={0.7} opacity={0.5} />
          ))}
        </g>
      );
    case "kaftan":
      return (
        <g>
          <path d={body} fill={color} />
          {neckline}
          <path d={`M${cx - 7} ${sy - 3} Q${cx} ${sy + 6} ${cx + 7} ${sy - 3} M${cx} ${sy + 3} v13`} stroke="#f6c915" strokeWidth={1.3} fill="none" />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={cx + (i % 2 ? 2 : -2)} cy={sy + 6 + i * 3} r={0.8} fill="#f6c915" />
          ))}
        </g>
      );
    default: // tee
      return (
        <g>
          <path d={body} fill={color} />
          {neckline}
          <path d={`M${cx - 7} ${sy - 3.5} Q${cx} ${sy + 4} ${cx + 7} ${sy - 3.5}`} stroke={dark} strokeWidth={1.2} fill="none" />
        </g>
      );
  }
};

interface Props {
  config: AvatarConfig;
  size?: number;
  title?: string;
  className?: string;
}

const AvatarArt: React.FC<Props> = ({ config: c, size = 64, title, className }) => {
  const rawId = useId();
  const gid = `av${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const g = geometry(c.age);
  const skinOpt = SKIN_TONES.find((s) => s.id === c.skin) || SKIN_TONES[2];
  const skin = skinOpt.color;
  const skinShade = skinOpt.shade;
  const bg = BACKGROUNDS.find((b) => b.id === c.bg) || BACKGROUNDS[0];
  const hair = (HAIR_COLORS.find((h) => h.id === c.hairColor) || HAIR_COLORS[0]).color;
  const outfit = (OUTFIT_COLORS.find((o) => o.id === c.outfitColor) || OUTFIT_COLORS[0]).color;
  const { cx, cy, rx, ry, eyeY, eyeR, eyeDX } = g;
  const young = c.age === "kid" || c.age === "teen";
  const mouthY = cy + ry * 0.5;
  const browY = eyeY - (young ? 6.5 : 5.5);
  const hairUnderHat = c.headwear === "cap" || c.headwear === "beanie" || c.headwear === "headwrap";

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={title || "Avatar"} className={className} style={{ display: "block" }}>
      <defs>
        <linearGradient id={`${gid}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={bg.from} />
          <stop offset="1" stopColor={bg.to} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${gid}bg)`} />
      <circle cx="82" cy="18" r="16" fill="#fff" opacity="0.12" />

      <BackHair c={c} g={g} hair={hair} />
      <Outfit c={c} g={g} color={outfit} skin={skin} />
      <rect x={cx - 6} y={g.chin - 6} width={12} height={g.sy - g.chin + 4} rx={4} fill={skinShade} />

      {/* ears */}
      <circle cx={cx - rx} cy={eyeY + 1.5} r={4.2} fill={skin} />
      <circle cx={cx + rx} cy={eyeY + 1.5} r={4.2} fill={skin} />
      <circle cx={cx - rx} cy={eyeY + 1.5} r={2} fill={skinShade} />
      <circle cx={cx + rx} cy={eyeY + 1.5} r={2} fill={skinShade} />

      {/* head */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={skin} />
      <ellipse cx={cx} cy={cy + ry * 0.55} rx={rx * 0.75} ry={ry * 0.35} fill={skinShade} opacity={0.25} />

      {/* cheeks */}
      {(young || c.base === "female") && (
        <>
          <ellipse cx={cx - eyeDX - 3} cy={eyeY + 7} rx={3.2} ry={2} fill="#ff7a8a" opacity={0.22} />
          <ellipse cx={cx + eyeDX + 3} cy={eyeY + 7} rx={3.2} ry={2} fill="#ff7a8a" opacity={0.22} />
        </>
      )}

      {/* brows */}
      <path d={`M${cx - eyeDX - 3.5} ${browY + 0.6} Q${cx - eyeDX} ${browY - 1.4} ${cx - eyeDX + 3.5} ${browY + 0.4}`} stroke={c.hair === "bald" ? shade(skin, -60) : hair} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d={`M${cx + eyeDX - 3.5} ${browY + 0.4} Q${cx + eyeDX} ${browY - 1.4} ${cx + eyeDX + 3.5} ${browY + 0.6}`} stroke={c.hair === "bald" ? shade(skin, -60) : hair} strokeWidth={1.6} fill="none" strokeLinecap="round" />

      {/* eyes */}
      <circle cx={cx - eyeDX} cy={eyeY} r={eyeR} fill={INK} />
      {c.expression === "wink" ? (
        <path d={`M${cx + eyeDX - 3} ${eyeY + 0.5} Q${cx + eyeDX} ${eyeY - 2.5} ${cx + eyeDX + 3} ${eyeY + 0.5}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      ) : (
        <circle cx={cx + eyeDX} cy={eyeY} r={eyeR} fill={INK} />
      )}
      <circle cx={cx - eyeDX + eyeR * 0.35} cy={eyeY - eyeR * 0.35} r={eyeR * 0.32} fill="#fff" />
      {c.expression !== "wink" && <circle cx={cx + eyeDX + eyeR * 0.35} cy={eyeY - eyeR * 0.35} r={eyeR * 0.32} fill="#fff" />}
      {c.base === "female" && (
        <path d={`M${cx - eyeDX - eyeR - 0.8} ${eyeY - 0.5} l-1.4 -1.2 M${cx + eyeDX + eyeR + 0.8} ${eyeY - 0.5} l1.4 -1.2`} stroke={INK} strokeWidth={1} strokeLinecap="round" />
      )}

      {/* nose */}
      <path d={`M${cx - 1.6} ${eyeY + 6.5} Q${cx} ${eyeY + 8.4} ${cx + 1.6} ${eyeY + 6.5}`} stroke={skinShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />

      {/* age lines */}
      {c.age === "mature" && (
        <g stroke={skinShade} strokeWidth={0.9} fill="none" strokeLinecap="round">
          <path d={`M${cx - eyeDX - 5} ${eyeY + 1} l-2 1 M${cx + eyeDX + 5} ${eyeY + 1} l2 1`} />
          <path d={`M${cx - 8} ${mouthY - 4} q-1.5 3 0 5 M${cx + 8} ${mouthY - 4} q1.5 3 0 5`} />
        </g>
      )}

      <FacialHair c={c} g={g} hair={hair} />

      {/* mouth */}
      {c.expression === "grin" ? (
        <g>
          <path d={`M${cx - 6} ${mouthY - 1} Q${cx} ${mouthY + 7} ${cx + 6} ${mouthY - 1}Z`} fill="#7a2532" />
          <path d={`M${cx - 4.8} ${mouthY - 0.6} L${cx + 4.8} ${mouthY - 0.6} L${cx + 3.6} ${mouthY + 1.4} L${cx - 3.6} ${mouthY + 1.4}Z`} fill="#fff" />
        </g>
      ) : c.expression === "calm" ? (
        <path d={`M${cx - 4} ${mouthY} Q${cx} ${mouthY + 1.8} ${cx + 4} ${mouthY}`} stroke={INK} strokeWidth={1.5} fill="none" strokeLinecap="round" />
      ) : (
        <path d={`M${cx - 5} ${mouthY - 1} Q${cx} ${mouthY + 4.5} ${cx + 5} ${mouthY - 1}`} stroke={INK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      )}

      {!(hairUnderHat && ["buzz", "fade", "side_part", "cornrows", "mohawk", "bald"].includes(c.hair)) && <FrontHair c={c} g={g} hair={hair} />}
      <Glasses c={c} g={g} />
      <Headwear c={c} g={g} color={outfit === "#f3f2ec" ? "#4b5a2a" : shade(outfit, 10)} />
      <Accessory c={c} g={g} outfit={outfit} />
    </svg>
  );
};

export default AvatarArt;
