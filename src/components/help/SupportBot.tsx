import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, LifeBuoy, MessageCircle, RotateCcw, Send, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useSupportBot, type ChatMessage } from "../../contexts/SupportBotContext";
import { QUICK_PROMPTS, type BotReply } from "../../lib/help/bot";
import { PATHS } from "../../routes/paths";

/** Routes where a floating button would get in the way (the full-screen live classroom). */
const HIDDEN_ON = [/^\/app\/live\//];

const WhatsAppIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.24.68-1.42 1.3-1.95 1.35-.5.05-.97.23-3.27-.68-2.77-1.09-4.53-3.92-4.67-4.1-.13-.18-1.11-1.48-1.11-2.82 0-1.34.7-2 .95-2.27.25-.27.54-.34.72-.34h.52c.17 0 .39-.06.61.47.24.56.79 1.92.86 2.06.07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.35-.41.47-.14.14-.28.28-.12.56.16.27.71 1.17 1.53 1.9 1.05.94 1.94 1.23 2.21 1.37.27.14.43.11.59-.07.16-.18.68-.8.86-1.07.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.17 1.33Z" />
  </svg>
);

/** One bot message: paragraphs, steps, tips, page links, suggestions and the right follow-up buttons. */
function BotBubble({ msg, onNavigate }: { msg: ChatMessage; onNavigate: () => void }) {
  const { showArticle, answerFlow, answerFeedback, whatsappHref, ask } = useSupportBot();
  const r = msg.reply as BotReply;
  return (
    <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-[var(--color-card-border)] bg-[var(--color-card)] px-4 py-3 text-sm text-[var(--color-primary)] space-y-2.5">
      {r.text.map((p, i) => (
        <p key={i} className="leading-relaxed">{p}</p>
      ))}
      {r.steps && (
        <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed marker:text-[var(--color-muted)]">
          {r.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      )}
      {r.tips?.map((t, i) => (
        <p key={i} className="rounded-xl bg-[var(--lp-yellow-soft,rgba(255,208,0,.15))] px-3 py-2 text-[13px] leading-relaxed">💡 {t}</p>
      ))}
      {r.links && r.links.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {r.links.map((l) => (
            <Link key={l.to + l.label} to={l.to} onClick={onNavigate} className="btn btn-secondary !min-h-0 !py-1.5 !px-3 text-xs">
              {l.label}
            </Link>
          ))}
        </div>
      )}
      {r.chips && r.chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {r.chips.map((c) => (
            <button key={c} type="button" onClick={() => ask(c)} className="rounded-full border border-[var(--color-card-border)] px-3 py-1 text-xs hover:bg-[var(--row-bg)]">
              {c}
            </button>
          ))}
        </div>
      )}

      {r.flow && (
        <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Did this step work?">
          <button type="button" disabled={!!msg.answered} onClick={() => answerFlow(msg.id, "fixed")} className="btn btn-primary !min-h-0 !py-1.5 !px-3 text-xs disabled:opacity-50">
            That fixed it
          </button>
          <button type="button" disabled={!!msg.answered} onClick={() => answerFlow(msg.id, "not_fixed")} className="btn btn-secondary !min-h-0 !py-1.5 !px-3 text-xs disabled:opacity-50">
            Still not working
          </button>
        </div>
      )}

      {r.suggestions && r.suggestions.length > 0 && (
        <div className="pt-1">
          <p className="text-xs text-[var(--color-muted)] mb-1.5">Related</p>
          <div className="flex flex-wrap gap-1.5">
            {r.suggestions.map((s) => (
              <button key={s.id} type="button" onClick={() => showArticle(s.id, s.title)} className="inline-flex items-center gap-1 rounded-full border border-[var(--color-card-border)] px-3 py-1 text-xs hover:bg-[var(--row-bg)]">
                <BookOpen size={12} aria-hidden="true" /> {s.title}
              </button>
            ))}
          </div>
        </div>
      )}

      {r.askFeedback && !msg.answered && (
        <div className="flex items-center gap-2 pt-1 text-xs text-[var(--color-muted)]">
          <span>Did this answer your question?</span>
          <button type="button" onClick={() => answerFeedback(msg.id, true)} className="p-1.5 rounded-full hover:bg-[var(--row-bg)]" aria-label="Yes, that helped">
            <ThumbsUp size={14} />
          </button>
          <button type="button" onClick={() => answerFeedback(msg.id, false)} className="p-1.5 rounded-full hover:bg-[var(--row-bg)]" aria-label="No, I still need help">
            <ThumbsDown size={14} />
          </button>
        </div>
      )}

      {r.escalate && (
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn !min-h-0 !py-2 !px-3.5 text-xs text-white bg-[#1f9d55] hover:bg-[#178246] inline-flex items-center gap-2">
          <WhatsAppIcon size={15} /> Chat with us on WhatsApp
        </a>
      )}
    </div>
  );
}

/**
 * Floating help button plus the support chat, for signed-in parents and students.
 * Answers come from the Help Center knowledge base (lib/help) and live account data;
 * anything it can't solve goes to WhatsApp with the question pre-filled.
 */
export default function SupportBot() {
  const { role, isOpen, open, close, messages, ask, reset, whatsappHref } = useSupportBot();
  const { pathname } = useLocation();
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const visible = Boolean(role) && pathname.startsWith("/app") && !HIDDEN_ON.some((re) => re.test(pathname));

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  if (!visible || !role) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    ask(draft);
    setDraft("");
  };

  // Close after following a link on small screens, where the panel covers the page.
  const onNavigate = () => {
    if (window.matchMedia("(max-width: 640px)").matches) close();
  };

  return (
    <>
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          onClick={open}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold shadow-lg text-white bg-[var(--lp-green-deep,#023009)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lp-yellow,#FFD000)]"
          aria-label="Open help and support"
        >
          <LifeBuoy size={18} aria-hidden="true" />
          <span className="hidden sm:inline">Help</span>
        </button>
      )}

      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-labelledby="support-bot-title"
          className="fixed z-50 inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px] h-[min(640px,calc(100dvh-1.5rem))] flex flex-col rounded-3xl border border-[var(--color-card-border)] bg-[var(--color-surface)] shadow-2xl overflow-hidden"
        >
          <header className="flex items-center gap-3 px-4 py-3.5 text-white bg-[var(--lp-green-deep,#023009)]">
            <span className="grid place-items-center w-9 h-9 rounded-full bg-[var(--lp-yellow,#FFD000)] text-[#023009]">
              <LifeBuoy size={18} aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <h2 id="support-bot-title" className="text-sm font-semibold leading-tight">Yare Help</h2>
              <p className="text-xs text-white/75 truncate">Answers for {role === "parent" ? "parents" : "students"}, any time</p>
            </div>
            <Link to={PATHS.help} onClick={onNavigate} className="p-2 rounded-full hover:bg-white/10" aria-label="Open the Help Center" title="Help Center">
              <BookOpen size={17} />
            </Link>
            {messages.length > 0 && (
              <button type="button" onClick={reset} className="p-2 rounded-full hover:bg-white/10" aria-label="Start a new conversation" title="New conversation">
                <RotateCcw size={17} />
              </button>
            )}
            <button type="button" onClick={close} className="p-2 rounded-full hover:bg-white/10" aria-label="Close help">
              <X size={18} />
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-[var(--color-card-border)] bg-[var(--color-card)] px-4 py-3 text-sm text-[var(--color-primary)]">
                  <p className="leading-relaxed">
                    Hi! I'm the Yare Height help assistant. Ask me anything about{" "}
                    {role === "parent" ? "adding children, classes or payments" : "joining classes, your timetable or homework"}, or tap a question below.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5" aria-label="Suggested questions">
                  {QUICK_PROMPTS[role].map((q) => (
                    <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border border-[var(--color-card-border)] bg-[var(--color-card)] px-3 py-1.5 text-xs text-[var(--color-primary)] hover:bg-[var(--row-bg)]">
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) =>
              m.from === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-tr-md px-4 py-2.5 text-sm text-white bg-[var(--lp-green-deep,#023009)]">{m.text}</p>
                </div>
              ) : (
                <BotBubble key={m.id} msg={m} onNavigate={onNavigate} />
              ),
            )}
          </div>

          <div className="border-t border-[var(--color-card-border)] bg-[var(--color-card)] px-3 pt-3 pb-2 space-y-2">
            <form onSubmit={submit} className="flex items-center gap-2">
              <label htmlFor="support-bot-input" className="sr-only">Type your question</label>
              <input
                id="support-bot-input"
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your question…"
                maxLength={500}
                autoComplete="off"
                className="form-input flex-1 !rounded-full !py-2.5"
              />
              <button type="submit" disabled={!draft.trim()} className="grid place-items-center w-10 h-10 rounded-full text-white bg-[var(--lp-green-deep,#023009)] disabled:opacity-40" aria-label="Send">
                <Send size={16} />
              </button>
            </form>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-xs text-[var(--color-muted)] hover:text-[var(--color-primary)] py-1">
              <MessageCircle size={13} aria-hidden="true" /> Not sorted? Talk to a person on WhatsApp
            </a>
          </div>
        </section>
      )}
    </>
  );
}
