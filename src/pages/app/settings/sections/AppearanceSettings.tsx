import React, { useEffect, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { useTheme } from "../../../../contexts/ThemeContext";
import {
  ACCENT_PRESETS, contrastRatio, DEFAULT_ACCENT, MUTED_PRESETS, normalizeHex, TEXT_PRESETS, THEME_DEFAULTS, THEME_MODES, type ThemeMode,
} from "../../../../lib/theme";

const MODE_INFO: Record<ThemeMode, { label: string; hint: string }> = {
  light: { label: "Light", hint: "Clean white surfaces and a white sidebar." },
  dim: { label: "Dim", hint: "Soft dark theme with the deep green sidebar." },
  dark: { label: "Dark", hint: "True black pages, cards and sidebar." },
};

const PREVIEW: Record<ThemeMode, { bg: string; card: string; side: string; text: string }> = {
  light: { bg: "#eceff0", card: "#ffffff", side: "#ffffff", text: "#1d2414" },
  dim: { bg: "#0d1108", card: "#1a2012", side: "#023009", text: "#f3f5e8" },
  dark: { bg: "#000000", card: "#0a0a0a", side: "#000000", text: "#ffffff" },
};

/** Preset swatches + native colour wheel + hex box + reset, for one colour. */
const ColorControl: React.FC<{
  label: string;
  value: string | null;
  fallback: string;
  presets: string[];
  onChange: (hex: string | null) => void;
  warnAgainst?: string;
}> = ({ label, value, fallback, presets, onChange, warnAgainst }) => {
  const shown = value || fallback;
  const [hex, setHex] = useState(shown);
  useEffect(() => setHex(shown), [shown]);
  const low = warnAgainst ? contrastRatio(shown, warnAgainst) < 3 : false;
  const commit = (v: string) => {
    setHex(v);
    const n = normalizeHex(v);
    if (n) onChange(n);
  };
  return (
    <div className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[var(--color-text)]">{label}</span>
        <div className="flex items-center gap-2">
          <input type="color" aria-label={`${label}: colour wheel`} value={shown} onChange={(e) => commit(e.target.value)} className="h-8 w-10 cursor-pointer rounded-lg border border-[var(--color-card-border)] bg-transparent p-0.5" />
          <input
            aria-label={`${label}: hex colour`}
            value={hex}
            onChange={(e) => commit(e.target.value)}
            onBlur={() => setHex(shown)}
            maxLength={7}
            spellCheck={false}
            className="w-24 rounded-lg border border-[var(--color-card-border)] bg-[var(--color-card)] px-2 py-1.5 text-sm font-mono text-[var(--color-text)]"
          />
          <button type="button" className="btn-ghost !py-1.5 !px-2.5 text-xs" onClick={() => onChange(null)} disabled={!value} title="Use the default colour">
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`${label} presets`}>
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            aria-label={`${label} ${p}`}
            aria-pressed={shown.toLowerCase() === p.toLowerCase()}
            onClick={() => onChange(p)}
            className="relative grid h-8 w-8 place-items-center rounded-full border-2 border-[var(--color-card-border)] transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            style={{ background: p }}
          >
            {shown.toLowerCase() === p.toLowerCase() && <Check size={14} color={contrastRatio(p, "#ffffff") > 2 ? "#fff" : "#111"} />}
          </button>
        ))}
      </div>
      {low && <p className="mt-1 text-xs text-[var(--color-warning)]">This colour is hard to read on this theme's background. Try a lighter or darker one.</p>}
    </div>
  );
};

const AppearanceSettings: React.FC = () => {
  const { theme, setTheme, accent, setAccent, texts, setTextColors, resetTextColors } = useTheme();
  const customText = THEME_MODES.some((m) => texts[m].text || texts[m].muted);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="section-title">Appearance</h2>
        <p className="section-subtitle">Choose a theme, an accent colour and your own text colours. Your choices are remembered on this device.</p>
      </div>

      <section aria-labelledby="ap-theme" className="panel">
        <h3 id="ap-theme" className="font-semibold text-[var(--color-text)] mb-3">Theme</h3>
        <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-3">
          {THEME_MODES.map((m) => {
            const p = PREVIEW[m];
            const on = theme === m;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setTheme(m)}
                className={`rounded-2xl border-2 p-2 text-left transition-colors ${on ? "border-[var(--color-primary)]" : "border-[var(--color-card-border)] hover:border-[var(--color-muted)]"}`}
              >
                <div className="flex h-20 overflow-hidden rounded-xl" style={{ background: p.bg }} aria-hidden="true">
                  <div className="w-1/4 border-r" style={{ background: p.side, borderColor: "rgba(128,128,128,.25)" }}>
                    <div className="m-1.5 h-1.5 rounded-full" style={{ background: accent || DEFAULT_ACCENT[m] }} />
                    <div className="mx-1.5 mt-1 h-1 rounded-full opacity-40" style={{ background: m === "light" ? "#1d2414" : "#fff" }} />
                  </div>
                  <div className="flex-1 p-2">
                    <div className="h-full rounded-lg p-1.5" style={{ background: p.card }}>
                      <div className="h-1.5 w-1/2 rounded-full" style={{ background: texts[m].text || p.text }} />
                      <div className="mt-1 h-1 w-3/4 rounded-full" style={{ background: texts[m].muted || THEME_DEFAULTS[m].muted }} />
                      <div className="mt-2 h-2.5 w-1/3 rounded-full" style={{ background: accent || DEFAULT_ACCENT[m] }} />
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5 px-1">
                  <span className="font-semibold text-sm text-[var(--color-text)]">{MODE_INFO[m].label}</span>
                  {on && <Check size={14} className="text-[var(--color-primary)]" />}
                </div>
                <p className="px-1 text-xs text-[var(--color-muted)]">{MODE_INFO[m].hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="ap-accent" className="panel">
        <h3 id="ap-accent" className="font-semibold text-[var(--color-text)]">Accent colour</h3>
        <p className="text-sm text-[var(--color-muted)] mb-1">Used for buttons, highlights and the active menu item, in every theme.</p>
        <ColorControl label="Accent" value={accent} fallback={DEFAULT_ACCENT[theme]} presets={ACCENT_PRESETS} onChange={setAccent} />
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary">Sample button</button>
          <span className="pill" style={{ background: "var(--color-primary-soft)", color: "var(--color-text)" }}>Soft accent</span>
          <button type="button" className="btn-secondary" onClick={() => setAccent(null)} disabled={!accent}>
            <RotateCcw size={14} /> Reset accent
          </button>
        </div>
      </section>

      <section aria-labelledby="ap-text" className="panel">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="ap-text" className="font-semibold text-[var(--color-text)]">Text colours</h3>
            <p className="text-sm text-[var(--color-muted)]">Set the main and secondary text colour separately for each theme.</p>
          </div>
          <button type="button" className="btn-secondary" onClick={resetTextColors} disabled={!customText}>
            <RotateCcw size={14} /> Reset Theme Colors
          </button>
        </div>
        <div className="mt-3 grid gap-4 lg:grid-cols-3">
          {THEME_MODES.map((m) => (
            <div key={m} className="rounded-2xl border border-[var(--color-card-border)] p-3" style={{ background: THEME_DEFAULTS[m].card }}>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold" style={{ color: texts[m].text || THEME_DEFAULTS[m].text }}>
                  {MODE_INFO[m].label} theme {theme === m && <span className="text-xs font-normal">(current)</span>}
                </span>
              </div>
              <p className="text-xs mb-1" style={{ color: texts[m].muted || THEME_DEFAULTS[m].muted }}>
                Sample secondary text
              </p>
              <ColorControl
                label="Primary text"
                value={texts[m].text}
                fallback={THEME_DEFAULTS[m].text}
                presets={TEXT_PRESETS[m]}
                onChange={(v) => setTextColors(m, { text: v })}
                warnAgainst={THEME_DEFAULTS[m].card}
              />
              <ColorControl
                label="Secondary text"
                value={texts[m].muted}
                fallback={THEME_DEFAULTS[m].muted}
                presets={MUTED_PRESETS[m]}
                onChange={(v) => setTextColors(m, { muted: v })}
                warnAgainst={THEME_DEFAULTS[m].card}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default AppearanceSettings;
