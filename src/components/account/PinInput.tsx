import "./account.css";
import React, { useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Four single-digit boxes for a Quick PIN. Typing moves forward, Backspace moves back,
 * pasting "4831" fills all four. Digits are masked; the eye button shows or hides them
 * (`reveal` sets the starting state).
 */
interface Props {
  value: string;
  onChange: (pin: string) => void;
  label: string;
  reveal?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  idPrefix: string;
}

const PinInput: React.FC<Props> = ({ value, onChange, label, reveal = false, disabled, autoFocus, idPrefix }) => {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const [shown, setShown] = useState(reveal);
  const digits = [0, 1, 2, 3].map((i) => value[i] || "");

  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, 4));
  };

  return (
    <fieldset className="pin-input" disabled={disabled}>
      <legend className="form-label">{label}</legend>
      <div className="flex items-center gap-2.5">
        {digits.map((d, i) => (
          <input
            key={i}
            id={`${idPrefix}-${i}`}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type={shown ? "text" : "password"}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="one-time-code"
            maxLength={1}
            aria-label={`${label}, digit ${i + 1} of 4`}
            autoFocus={autoFocus && i === 0}
            value={d}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              if (!v) return setAt(i, "");
              setAt(i, v.slice(-1));
              if (i < 3) refs.current[i + 1]?.focus();
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) {
                setAt(i - 1, "");
                refs.current[i - 1]?.focus();
              } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
              else if (e.key === "ArrowRight" && i < 3) refs.current[i + 1]?.focus();
            }}
            onPaste={(e) => {
              const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
              if (!p) return;
              e.preventDefault();
              onChange(p);
              refs.current[Math.min(p.length, 3)]?.focus();
            }}
            className="pin-input__box"
          />
        ))}
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          className="pin-input__toggle"
          aria-label={shown ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={shown}
          title={shown ? "Hide PIN" : "Show PIN"}
        >
          {shown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </fieldset>
  );
};

export default PinInput;
