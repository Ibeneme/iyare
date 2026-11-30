import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ChevronRight,
  CreditCard,
  GraduationCap,
  LifeBuoy,
  Rocket,
  Search,
  Settings,
  ThumbsDown,
  ThumbsUp,
  Users2,
  Video,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { EmptyState, PageHeader } from "../../../components/ui";
import { useSupportBot } from "../../../contexts/SupportBotContext";
import { articlesForRole, categoriesForRole, getArticle, relatedArticles, searchHelp } from "../../../lib/help/search";
import type { HelpArticle, HelpCategory, HelpRole } from "../../../lib/help/types";

const CATEGORY_ICONS: Record<HelpCategory, LucideIcon> = {
  "getting-started": Rocket,
  classes: Video,
  schedule: CalendarDays,
  learning: GraduationCap,
  children: Users2,
  payments: CreditCard,
  account: Settings,
  troubleshooting: Wrench,
};

const KIND_LABEL: Record<HelpArticle["kind"], string> = { guide: "How-to", faq: "FAQ", troubleshoot: "Fix it" };

/** Articles shown first, before any search, for each role. */
const POPULAR: Record<HelpRole, string[]> = {
  parent: ["parent-add-child", "join-live-class", "parent-pay-transfer", "free-trial", "payment-not-showing", "cant-join-class"],
  student: ["join-live-class", "camera-mic-blocked", "timetable", "assignments", "cant-sign-in", "view-only"],
};

function ArticleRow({ a, onOpen }: { a: HelpArticle; onOpen: (id: string) => void }) {
  const Icon = CATEGORY_ICONS[a.category];
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(a.id)}
        className="w-full text-left flex items-start gap-3 rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] px-4 py-3.5 hover:bg-[var(--row-bg)] transition-colors"
      >
        <span className="mt-0.5 grid place-items-center w-8 h-8 shrink-0 rounded-xl bg-[var(--lp-green-soft,rgba(2,48,9,.08))] text-[var(--lp-green-deep,#023009)] dark:text-emerald-300">
          <Icon size={16} aria-hidden="true" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--color-primary)]">{a.title}</span>
            <span className="text-[10px] uppercase tracking-wide rounded-md px-1.5 py-0.5 border border-[var(--color-card-border)] text-[var(--color-muted)]">
              {KIND_LABEL[a.kind]}
            </span>
          </span>
          <span className="block text-sm text-[var(--color-muted)] mt-0.5 leading-snug">{a.summary}</span>
        </span>
        <ChevronRight size={16} className="mt-1.5 shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
      </button>
    </li>
  );
}

function ArticleView({ a, role, onBack, onOpen }: { a: HelpArticle; role: HelpRole; onBack: () => void; onOpen: (id: string) => void }) {
  const { showArticle, whatsappHref } = useSupportBot();
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const related = relatedArticles(a, role);
  const Icon = CATEGORY_ICONS[a.category];

  return (
    <article className="panel space-y-5" aria-labelledby="help-article-title">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-muted)] hover:text-[var(--color-primary)]">
        <ArrowLeft size={16} /> All help topics
      </button>

      <header className="space-y-2">
        <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wide text-[var(--color-muted)]">
          <Icon size={13} aria-hidden="true" /> {KIND_LABEL[a.kind]}
        </p>
        <h2 id="help-article-title" className="text-2xl font-semibold text-[var(--color-primary)] tracking-tight">{a.title}</h2>
        <p className="text-[var(--color-muted)] leading-relaxed">{a.summary}</p>
      </header>

      {a.kind === "guide" && (
        <ol className="space-y-3">
          {a.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid place-items-center w-7 h-7 shrink-0 rounded-full text-xs font-semibold text-white bg-[var(--lp-green-deep,#023009)]">{i + 1}</span>
              <span className="pt-0.5 leading-relaxed text-[var(--color-primary)]">{s}</span>
            </li>
          ))}
        </ol>
      )}
      {a.kind === "faq" && (
        <div className="space-y-3 leading-relaxed text-[var(--color-primary)]">
          {a.answer.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      )}
      {a.kind === "troubleshoot" && (
        <div className="space-y-3">
          <p className="text-sm text-[var(--color-muted)]">Try these in order. Most problems are fixed by the first two.</p>
          <ol className="space-y-3">
            {a.checks.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid place-items-center w-7 h-7 shrink-0 rounded-full text-xs font-semibold text-[#023009] bg-[var(--lp-yellow,#FFD000)]">{i + 1}</span>
                <span className="pt-0.5 leading-relaxed text-[var(--color-primary)]">{s}</span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => showArticle(a.id)} className="btn btn-primary">
            <LifeBuoy size={16} /> Walk me through it
          </button>
        </div>
      )}

      {a.kind === "guide" && a.tips && a.tips.length > 0 && (
        <div className="rounded-2xl bg-[var(--lp-yellow-soft,rgba(255,208,0,.15))] px-4 py-3 space-y-1.5 text-sm text-[var(--color-primary)]">
          {a.tips.map((t, i) => <p key={i}>💡 {t}</p>)}
        </div>
      )}

      {a.links && a.links.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {a.links.map((l) => (
            <Link key={l.to + l.label} to={l.to} className="btn btn-secondary">{l.label}</Link>
          ))}
        </div>
      )}

      <footer className="border-t border-[var(--color-card-border)] pt-4 space-y-3">
        {vote === null ? (
          <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-muted)]">
            <span>Was this helpful?</span>
            <button type="button" onClick={() => setVote("up")} className="btn btn-secondary !min-h-0 !py-1.5 !px-3 text-sm"><ThumbsUp size={14} /> Yes</button>
            <button type="button" onClick={() => setVote("down")} className="btn btn-secondary !min-h-0 !py-1.5 !px-3 text-sm"><ThumbsDown size={14} /> No</button>
          </div>
        ) : vote === "up" ? (
          <p className="text-sm text-[var(--color-muted)]">Thanks for letting us know!</p>
        ) : (
          <div className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-surface)] p-4 space-y-3">
            <p className="text-sm text-[var(--color-primary)]">Sorry this didn't solve it. Ask our assistant, or chat with a person on WhatsApp.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => showArticle(a.id)} className="btn btn-secondary">Ask the assistant</button>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn text-white bg-[#1f9d55] hover:bg-[#178246]">Chat on WhatsApp</a>
            </div>
          </div>
        )}
        {related.length > 0 && (
          <div>
            <p className="text-sm font-semibold text-[var(--color-primary)] mb-2">Related</p>
            <ul className="space-y-1">
              {related.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => onOpen(r.id)} className="text-sm text-[var(--color-primary)] hover:underline inline-flex items-center gap-1.5">
                    <BookOpen size={13} aria-hidden="true" /> {r.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </footer>
    </article>
  );
}

/**
 * /app/help: role-specific guides, FAQs and troubleshooters with search and category filters.
 * Content lives in lib/help/knowledgeBase.ts (shared with the support bot).
 */
export default function HelpCenterPage() {
  const { role, open, whatsappHref } = useSupportBot();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const category = (params.get("category") as HelpCategory | null) ?? null;
  const articleId = params.get("article");

  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: !("article" in patch) });
  };

  const helpRole: HelpRole = role ?? "parent";
  const categories = useMemo(() => categoriesForRole(helpRole), [helpRole]);
  const all = useMemo(() => articlesForRole(helpRole), [helpRole]);

  const results = useMemo(() => {
    if (q.trim()) return searchHelp(q, helpRole, { category: category ?? undefined, minScore: 1.5 }).map((h) => h.article);
    if (category) return all.filter((a) => a.category === category);
    return null;
  }, [q, category, helpRole, all]);

  const popular = useMemo(() => POPULAR[helpRole].map((id) => all.find((a) => a.id === id)).filter((a): a is HelpArticle => Boolean(a)), [helpRole, all]);
  const article = articleId ? getArticle(articleId, helpRole) : undefined;
  const openArticle = (id: string) => {
    setParam({ article: id });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!role) {
    return (
      <div className="page">
        <EmptyState icon={LifeBuoy} title="Help for parents and students" text="The Help Center is for parent and student accounts." />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Support"
        title="Help Center"
        highlight="Help"
        subtitle={role === "parent" ? "Guides and answers for parents: children, classes and payments." : "Guides and answers for students: classes, timetable and homework."}
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={open} className="btn btn-primary"><LifeBuoy size={16} /> Ask the assistant</button>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">WhatsApp us</a>
          </div>
        }
      />

      {article ? (
        <ArticleView key={article.id} a={article} role={helpRole} onBack={() => setParam({ article: null })} onOpen={openArticle} />
      ) : (
        <>
          <div className="panel space-y-4">
            <label className="relative block">
              <span className="sr-only">Search help</span>
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => setParam({ q: e.target.value || null })}
                placeholder={role === "parent" ? "Search, e.g. \"add a child\" or \"bank transfer\"" : "Search, e.g. \"join class\" or \"camera\""}
                className="form-input w-full !pl-11 !py-3 !rounded-2xl"
                autoComplete="off"
              />
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              <button
                type="button"
                onClick={() => setParam({ category: null })}
                aria-pressed={!category}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors ${!category ? "bg-[var(--lp-green-deep,#023009)] text-white border-transparent" : "border-[var(--color-card-border)] text-[var(--color-primary)] hover:bg-[var(--row-bg)]"}`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setParam({ category: category === c.id ? null : c.id })}
                  aria-pressed={category === c.id}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium border transition-colors ${category === c.id ? "bg-[var(--lp-green-deep,#023009)] text-white border-transparent" : "border-[var(--color-card-border)] text-[var(--color-primary)] hover:bg-[var(--row-bg)]"}`}
                >
                  {c.label} <span className="opacity-60">{c.count}</span>
                </button>
              ))}
            </div>
          </div>

          {results ? (
            <section className="panel space-y-3" aria-live="polite">
              <h2 className="text-sm font-semibold text-[var(--color-muted)]">
                {results.length} result{results.length === 1 ? "" : "s"}
                {q && <> for “{q}”</>}
                {category && <> in {categories.find((c) => c.id === category)?.label}</>}
              </h2>
              {results.length ? (
                <ul className="space-y-2">{results.map((a) => <ArticleRow key={a.id} a={a} onOpen={openArticle} />)}</ul>
              ) : (
                <EmptyState
                  icon={Search}
                  title="No matching articles"
                  text="Try other words, ask the assistant, or message us on WhatsApp."
                  action={<button type="button" onClick={open} className="btn btn-primary">Ask the assistant</button>}
                />
              )}
            </section>
          ) : (
            <>
              <section className="panel space-y-3">
                <h2 className="text-lg font-semibold text-[var(--color-primary)]">Popular for {role === "parent" ? "parents" : "students"}</h2>
                <ul className="grid gap-2 md:grid-cols-2">{popular.map((a) => <ArticleRow key={a.id} a={a} onOpen={openArticle} />)}</ul>
              </section>
              <section className="space-y-3" aria-labelledby="help-topics">
                <h2 id="help-topics" className="text-lg font-semibold text-[var(--color-primary)] px-1">Browse by topic</h2>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {categories.map((c) => {
                    const Icon = CATEGORY_ICONS[c.id];
                    return (
                      <li key={c.id}>
                        <button type="button" onClick={() => setParam({ category: c.id })} className="panel w-full h-full text-left space-y-2 hover:bg-[var(--row-bg)] transition-colors">
                          <span className="grid place-items-center w-10 h-10 rounded-2xl bg-[var(--lp-yellow,#FFD000)] text-[#023009]"><Icon size={18} aria-hidden="true" /></span>
                          <span className="block font-semibold text-[var(--color-primary)]">{c.label}</span>
                          <span className="block text-sm text-[var(--color-muted)]">{c.description}</span>
                          <span className="block text-xs text-[var(--color-muted)]">{c.count} article{c.count === 1 ? "" : "s"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </>
          )}

          <section className="panel flex flex-col sm:flex-row sm:items-center gap-4">
            <span className="grid place-items-center w-12 h-12 shrink-0 rounded-2xl text-white bg-[#1f9d55]"><LifeBuoy size={22} aria-hidden="true" /></span>
            <div className="flex-1">
              <h2 className="font-semibold text-[var(--color-primary)]">Still need help?</h2>
              <p className="text-sm text-[var(--color-muted)]">Chat with a person on WhatsApp. We'll include your account type so we can help faster.</p>
            </div>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn text-white bg-[#1f9d55] hover:bg-[#178246]">Chat with us on WhatsApp</a>
          </section>
        </>
      )}
    </div>
  );
}
