import React from "react";
import { Moon, MoonStar, Sun } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import type { ThemeMode } from "../../lib/theme";

const OPTIONS: { id: ThemeMode; label: string; Icon: React.ComponentType<{ size?: number }> }[] = [
  { id: "light", label: "Light", Icon: Sun },
  { id: "dim", label: "Dim", Icon: Moon },
  { id: "dark", label: "Dark", Icon: MoonStar },
];

/**
 * The three themes side by side (Light / Dim / Dark). `onSidebar` uses the sidebar colours;
 * `compact` shows icons only (labels stay available to screen readers and as tooltips).
 */
const ThemePicker: React.FC<{ onSidebar?: boolean; compact?: boolean; className?: string }> = ({ onSidebar = false, compact = false, className = "" }) => {
  const { theme, setTheme } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`flex w-full items-center gap-1 rounded-full p-1 ${onSidebar ? "bg-[rgb(var(--sb-rgb)/0.1)]" : "bg-[var(--color-surface-alt)] border border-[var(--color-card-border)]"} ${className}`}
    >
      {OPTIONS.map(({ id, label, Icon }) => {
        const on = theme === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${label} theme`}
            title={`${label} theme`}
            onClick={() => setTheme(id)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
              on
                ? "bg-[var(--color-primary)] text-[var(--color-primary-contrast)] shadow-sm"
                : onSidebar
                  ? "text-[var(--color-sidebar-text)] hover:bg-[rgb(var(--sb-rgb)/0.1)]"
                  : "text-[var(--color-muted)] hover:text-[var(--color-text)]"
            }`}
          >
            <Icon size={14} />
            {!compact && <span className="truncate">{label}</span>}
          </button>
        );
      })}
    </div>
  );
};

export default ThemePicker;
