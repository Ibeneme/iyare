import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import "../account/account.css";

/**
 * A small "new feature" callout. Once dismissed it stays hidden on this browser
 * (remembered in localStorage under `yare:hint:<id>`).
 */
const storageKey = (id: string) => `yare:hint:${id}`;

const isDismissed = (id: string) => {
  try {
    return localStorage.getItem(storageKey(id)) === "dismissed";
  } catch {
    return false;
  }
};

interface Props {
  id: string;
  title: string;
  children: React.ReactNode;
  /** Optional call to action, e.g. a link or button. */
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const FeatureHint: React.FC<Props> = ({ id, title, children, action, icon, className = "" }) => {
  const [open, setOpen] = useState(() => !isDismissed(id));

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(storageKey(id), "dismissed");
    } catch {
      /* private mode: hides for this visit only */
    }
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          role="note"
          aria-label={title}
          initial={{ opacity: 0, y: -6, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -6, height: 0 }}
          transition={{ duration: 0.22 }}
          className={`feature-hint ${className}`}
        >
          <div className="feature-hint__inner">
            <span className="feature-hint__icon" aria-hidden="true">
              {icon || <Sparkles className="w-4 h-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="feature-hint__title">{title}</p>
              <div className="feature-hint__body">{children}</div>
              {action && <div className="mt-2">{action}</div>}
            </div>
            <button type="button" onClick={dismiss} className="feature-hint__close" aria-label={`Dismiss: ${title}`}>
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default FeatureHint;
