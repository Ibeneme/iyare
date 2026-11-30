import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BarChart3, BookOpen, CheckCircle, ChevronDown, GraduationCap, Globe2, Laptop, UserPlus } from "lucide-react";
import { SectionLabel } from "../Shared/index";
import { FAQS, type FaqIcon } from "./faqData";

const ICONS: Record<FaqIcon, React.ReactNode> = {
  BarChart3: <BarChart3 size={18} />,
  BookOpen: <BookOpen size={18} />,
  CheckCircle: <CheckCircle size={18} />,
  Globe2: <Globe2 size={18} />,
  GraduationCap: <GraduationCap size={18} />,
  Laptop: <Laptop size={18} />,
  UserPlus: <UserPlus size={18} />,
};

/** Renders **bold** markers inside a line. */
const Rich: React.FC<{ text: string }> = ({ text }) => (
  <>{text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-[var(--lp-ink)]">{part}</strong> : <React.Fragment key={i}>{part}</React.Fragment>))}</>
);

/** Accordion of common questions. */
const FaqSection: React.FC = () => {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section aria-labelledby="faq-title" className="lp-section">
      <div className="lp-container max-w-4xl">
        <div className="text-center">
          <SectionLabel dot>Frequently asked</SectionLabel>
          <h2 id="faq-title" className="lp-h2 mt-5">Your questions, <span className="lp-gradient-text">answered</span></h2>
          <p className="lp-lead mt-4">From Lagos to London, here is what parents ask us most.</p>
        </div>

        <div className="mt-12 space-y-3">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={f.question} className="lp-card overflow-hidden" style={isOpen ? { borderColor: "var(--lp-green-mid)" } : undefined}>
                <h3>
                  <button
                    id={`faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="w-full flex items-center gap-4 px-5 py-4 text-left cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-full grid place-items-center shrink-0" style={isOpen ? { background: "var(--lp-green)", color: "#fff" } : { background: "var(--lp-yellow)", color: "var(--lp-on-yellow)" }}>{ICONS[f.icon]}</span>
                    <span className="flex-1 font-semibold text-base sm:text-lg">{f.question}</span>
                    <ChevronDown className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} size={20} />
                  </button>
                </h3>
                {/* Always in the page (crawlers and in-page search can read every answer); collapsed when closed. */}
                <motion.div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  aria-hidden={!isOpen}
                  initial={false}
                  animate={
                    isOpen
                      ? { height: "auto", opacity: 1, visibility: "visible" }
                      : { height: 0, opacity: 0, transitionEnd: { visibility: "hidden" } }
                  }
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 sm:pl-[4.5rem] space-y-2 text-sm sm:text-base leading-relaxed lp-muted">
                    {f.answer.map((line, k) => (<p key={k}><Rich text={line} /></p>))}
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <p className="lp-muted mb-4">Still curious?</p>
          <a href="mailto:support@yare.ng" className="lp-btn lp-btn--dark lp-btn--lg">Contact support <ArrowRight size={18} /></a>
        </div>
      </div>
    </section>
  );
};

export default FaqSection;
