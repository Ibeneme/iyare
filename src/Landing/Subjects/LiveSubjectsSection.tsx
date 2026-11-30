import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Beaker, BookOpen, Brain, Calculator, Code2, Globe2, RefreshCw, Users } from "lucide-react";
import { PATHS } from "../../routes/paths";
import { fetchPublicSubjects, type PublicSubject } from "../../lib/identity";

/**
 * Live list of active subjects from the database (GET /api/subject/public, no sign-in).
 * Shows skeleton cards while loading; if the API can't be reached it says so quietly and the
 * page falls back to the subject groups below it.
 */

const iconFor = (name: string) => {
  const n = name.toLowerCase();
  if (/math|algebra|calcul|statist|account|econom/.test(n)) return Calculator;
  if (/physic|chem|bio|science|agric/.test(n)) return Beaker;
  if (/code|comput|program|ict|tech|data/.test(n)) return Code2;
  if (/english|french|igbo|yoruba|hausa|language|literat/.test(n)) return Globe2;
  if (/reason|logic|aptitude|verbal/.test(n)) return Brain;
  return BookOpen;
};

const TONES = ["lp-card--soft", "lp-card--yellow", "lp-card--sand"];

type State = { status: "loading" } | { status: "ready"; subjects: PublicSubject[] } | { status: "error" };

const LiveSubjectsSection: React.FC = () => {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: "loading" });
    fetchPublicSubjects(ctrl.signal)
      .then((subjects) => setState({ status: "ready", subjects }))
      .catch((e) => {
        if (!ctrl.signal.aborted && e?.name !== "CanceledError") setState({ status: "error" });
      });
    return () => ctrl.abort();
  }, [attempt]);

  // Nothing published yet: the subject groups below cover it.
  if (state.status === "ready" && state.subjects.length === 0) return null;

  return (
    <section aria-labelledby="live-subjects-title" className="pb-12" aria-busy={state.status === "loading"}>
      <div className="lp-container">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
          <div>
            <h2 id="live-subjects-title" className="lp-h3" style={{ fontSize: "1.8rem" }}>
              Subjects running now
            </h2>
            <p className="mt-1 text-sm lp-muted">Live from our classrooms, updated as new subjects open.</p>
          </div>
          {state.status === "ready" && (
            <span className="pill pill--green">
              {state.subjects.length} subject{state.subjects.length === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {state.status === "loading" && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-label="Loading subjects">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="lp-card lp-card--soft p-6 animate-pulse" aria-hidden="true">
                <div className="w-12 h-12 rounded-2xl" style={{ background: "var(--lp-line)" }} />
                <div className="h-5 w-2/3 rounded-lg mt-5" style={{ background: "var(--lp-line)" }} />
                <div className="h-3 w-full rounded mt-3" style={{ background: "var(--lp-line)" }} />
                <div className="h-3 w-4/5 rounded mt-2" style={{ background: "var(--lp-line)" }} />
              </div>
            ))}
          </div>
        )}

        {state.status === "error" && (
          <div className="lp-card lp-card--sand p-5 flex flex-wrap items-center justify-between gap-3" role="status">
            <p className="text-sm lp-muted">We couldn't load the live subject list just now. Here are our subject groups instead.</p>
            <button type="button" onClick={() => setAttempt((a) => a + 1)} className="lp-btn lp-btn--dark">
              <RefreshCw size={15} /> Try again
            </button>
          </div>
        )}

        {state.status === "ready" && (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {state.subjects.map((s, i) => {
              const Icon = iconFor(s.name);
              return (
                <motion.li
                  key={s._id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: (i % 3) * 0.06 }}
                  className={`lp-card ${TONES[i % TONES.length]} p-6 flex flex-col`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-12 h-12 grid place-items-center rounded-2xl shrink-0" style={{ background: "var(--lp-green)", color: "var(--lp-on-green)" }}>
                      <Icon className="w-6 h-6" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-lg leading-tight">{s.name}</h3>
                      {s.code && <p className="text-xs lp-muted tracking-wide">{s.code}</p>}
                    </div>
                  </div>
                  {s.description && <p className="mt-3 text-sm leading-relaxed lp-muted line-clamp-3">{s.description}</p>}
                  {s.grades.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Class levels">
                      {s.grades.slice(0, 6).map((g) => (
                        <li key={g} className="pill text-[11px]">{g}</li>
                      ))}
                      {s.grades.length > 6 && <li className="pill text-[11px]">+{s.grades.length - 6} more</li>}
                    </ul>
                  )}
                  <div className="mt-auto pt-5 flex items-center justify-between gap-3 text-xs lp-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={14} /> {s.classCount} class{s.classCount === 1 ? "" : "es"}
                    </span>
                    <Link to={PATHS.pricing} className="inline-flex items-center gap-1 font-semibold" style={{ color: "var(--lp-ink)" }}>
                      Enrol <ArrowRight size={14} />
                    </Link>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};

export default LiveSubjectsSection;
