import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, BarChart3, CheckCircle2, Mail, MailWarning, RefreshCw, UserX, Users } from "lucide-react";
import axiosInstance from "../../../lib/axiosInstance";
import { PageHeader, Panel, EmptyState, StatCard } from "../../../components/ui";

type Range = "today" | "7d" | "30d" | "all";
type PageRole = "all" | "student" | "parent" | "teacher" | "admin";

interface Summary {
  range: Range;
  totals: { pageViews: number; featureUses: number; logins: number; activeUsers: number };
  pages: Record<PageRole, { path: string; views: number; users: number }[]>;
  features: { id: string; label: string; uses: number; users: number }[];
  topUsers: Record<"student" | "parent" | "teacher", { userId: string; name: string; email: string; logins: number; activeDays: number; lastActiveAt: string }[]>;
}

interface AlertRow {
  _id: string;
  reason: "no_show" | "wrong_section";
  teacherName: string;
  teacherEmail: string;
  classTitle: string;
  subjectName: string;
  scheduledAt: string;
  assignedTeacherName?: string;
  detail: string;
  emailStatus: "pending" | "sent" | "failed" | "skipped";
  emailedTo: string[];
  emailError?: string;
  resolved: boolean;
  createdAt: string;
}

const RANGES: { id: Range; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "all", label: "All time" },
];
const PAGE_TABS: { id: PageRole; label: string }[] = [
  { id: "all", label: "All" },
  { id: "student", label: "Students" },
  { id: "parent", label: "Parents" },
  { id: "teacher", label: "Teachers" },
  { id: "admin", label: "Admins" },
];
const USER_TABS = [
  { id: "student", label: "Students" },
  { id: "parent", label: "Parents" },
  { id: "teacher", label: "Teachers" },
] as const;

const fmt = (n: number) => n.toLocaleString();
const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
};

const Tabs = <T extends string>({ items, value, onChange, label }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) => (
  <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full bg-[var(--color-surface)] p-1 border border-[var(--color-card-border)]">
    {items.map((t) => (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={value === t.id}
        onClick={() => onChange(t.id)}
        className={`px-3 py-1.5 text-sm rounded-full font-semibold transition-colors ${value === t.id ? "bg-[var(--color-text)] text-white" : "text-[var(--color-muted)] hover:text-[var(--color-text)]"}`}
      >
        {t.label}
      </button>
    ))}
  </div>
);

/** Horizontal bar list: each row's bar is relative to the biggest value. */
const BarList: React.FC<{ rows: { key: string; label: string; value: number; sub?: string }[]; unit: string }> = ({ rows, unit }) => {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ol className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium text-[var(--color-text)]">
              <span className="text-[var(--color-muted)] tabular-nums mr-2">{i + 1}.</span>
              {r.label}
            </span>
            <span className="tabular-nums shrink-0 text-[var(--color-muted)]">
              <strong className="text-[var(--color-text)]">{fmt(r.value)}</strong> {unit}
              {r.sub && <span className="hidden sm:inline"> · {r.sub}</span>}
            </span>
          </div>
          <div className="h-2 mt-1 rounded-full bg-[var(--color-surface)] overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-[var(--color-brand)]" style={{ width: `${Math.max(3, (r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
};

const EMAIL_PILL: Record<AlertRow["emailStatus"], { text: string; cls: string }> = {
  sent: { text: "Email sent", cls: "pill pill--green" },
  pending: { text: "Sending…", cls: "pill" },
  failed: { text: "Email failed", cls: "pill pill--yellow" },
  skipped: { text: "No email address", cls: "pill pill--yellow" },
};

export default function AnalyticsPage() {
  const [range, setRange] = useState<Range>("7d");
  const [pageTab, setPageTab] = useState<PageRole>("all");
  const [userTab, setUserTab] = useState<(typeof USER_TABS)[number]["id"]>("student");
  const [reason, setReason] = useState<"" | "no_show" | "wrong_section">("");
  const [data, setData] = useState<Summary | null>(null);
  const [alerts, setAlerts] = useState<AlertRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setFailed(false);
    try {
      const [s, a] = await Promise.all([
        axiosInstance.get("/api/analytics/summary", { params: { range } }),
        axiosInstance.get("/api/analytics/attendance-alerts", { params: { range, reason: reason || undefined } }),
      ]);
      setData(s.data.data);
      setAlerts(a.data.data);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }, [range, reason]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: string, what: "resend" | "resolve") => {
    try {
      const r = what === "resend" ? await axiosInstance.post(`/api/analytics/attendance-alerts/${id}/resend`) : await axiosInstance.patch(`/api/analytics/attendance-alerts/${id}/resolve`);
      setAlerts((list) => (list || []).map((x) => (x._id === id ? r.data.data : x)));
      toast.success(what === "resend" ? "Email sent again" : "Marked as handled");
    } catch {
      toast.error("That didn't work. Please try again.");
    }
  };

  const open = (alerts || []).filter((a) => !a.resolved).length;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Admin"
        title="Platform Analytics"
        highlight="Analytics"
        subtitle="Which pages and features people use, who signs in most, and teacher attendance alerts. Owner and test accounts are left out."
        actions={
          <button type="button" className="btn btn-secondary" onClick={() => void load()} disabled={busy}>
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} /> Refresh
          </button>
        }
      />

      <div className="mb-5">
        <Tabs items={RANGES} value={range} onChange={setRange} label="Date range" />
      </div>

      {failed && (
        <Panel>
          <EmptyState icon={AlertTriangle} title="Analytics couldn't load" text="Check your connection and try again." action={<button className="btn btn-secondary mt-2" onClick={() => void load()}>Try again</button>} />
        </Panel>
      )}

      {!failed && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard label="Page views" value={data ? fmt(data.totals.pageViews) : "…"} icon={BarChart3} />
            <StatCard label="Feature uses" value={data ? fmt(data.totals.featureUses) : "…"} icon={CheckCircle2} />
            <StatCard label="Sign-ins" value={data ? fmt(data.totals.logins) : "…"} icon={Users} />
            <StatCard label="Open attendance alerts" value={alerts ? String(open) : "…"} icon={UserX} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Top visited pages" subtitle="Ids in the address are grouped, e.g. /app/classes/:id" actions={<Tabs items={PAGE_TABS} value={pageTab} onChange={setPageTab} label="Role" />}>
              {!data ? (
                <p className="text-sm text-[var(--color-muted)]">Loading…</p>
              ) : data.pages[pageTab].length === 0 ? (
                <EmptyState icon={BarChart3} title="No page views yet" text="Views appear here as people use the app." />
              ) : (
                <BarList unit="views" rows={data.pages[pageTab].map((p) => ({ key: p.path, label: p.path, value: p.views, sub: `${p.users} ${p.users === 1 ? "person" : "people"}` }))} />
              )}
            </Panel>

            <Panel title="Most used features" subtitle="Live classes, Code Sandbox, Ranks, Timetable, Quick PIN, Support bot, downloads and more">
              {!data ? (
                <p className="text-sm text-[var(--color-muted)]">Loading…</p>
              ) : data.features.length === 0 ? (
                <EmptyState icon={CheckCircle2} title="No feature use yet" />
              ) : (
                <BarList unit="uses" rows={data.features.map((f) => ({ key: f.id, label: f.label, value: f.uses, sub: `${f.users} ${f.users === 1 ? "person" : "people"}` }))} />
              )}
            </Panel>
          </div>

          <Panel className="mt-6" title="Most active users" subtitle="Ranked by sign-ins in this period, with last activity" actions={<Tabs items={[...USER_TABS]} value={userTab} onChange={setUserTab} label="User type" />}>
            {!data ? (
              <p className="text-sm text-[var(--color-muted)]">Loading…</p>
            ) : data.topUsers[userTab].length === 0 ? (
              <EmptyState icon={Users} title="No sign-ins recorded yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[var(--color-muted)] text-xs uppercase tracking-wide">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Name</th>
                      <th className="py-2 pr-3 text-right">Sign-ins</th>
                      <th className="py-2 pr-3 text-right">Days active</th>
                      <th className="py-2 text-right">Last active</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topUsers[userTab].map((u, i) => (
                      <tr key={u.userId} className="border-t border-[var(--color-card-border)]">
                        <td className="py-2 pr-3 tabular-nums text-[var(--color-muted)]">{i + 1}</td>
                        <td className="py-2 pr-3">
                          <div className="font-medium text-[var(--color-text)]">{u.name}</div>
                          {u.email && <div className="text-xs text-[var(--color-muted)]">{u.email}</div>}
                        </td>
                        <td className="py-2 pr-3 text-right font-semibold tabular-nums">{fmt(u.logins)}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{u.activeDays}</td>
                        <td className="py-2 text-right text-[var(--color-muted)]" title={when(u.lastActiveAt)}>{ago(u.lastActiveAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel
            className="mt-6"
            title="Teacher class attendance alerts"
            subtitle="Teachers who missed a scheduled class, or tried to join a class that isn't theirs. Admins are emailed once per problem."
            actions={
              <Tabs
                items={[{ id: "" as const, label: "All" }, { id: "no_show" as const, label: "Missed class" }, { id: "wrong_section" as const, label: "Wrong section" }]}
                value={reason}
                onChange={setReason}
                label="Alert type"
              />
            }
          >
            {!alerts ? (
              <p className="text-sm text-[var(--color-muted)]">Loading…</p>
            ) : alerts.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="No attendance problems" text="Every scheduled class in this period was started by its teacher." />
            ) : (
              <ul className="space-y-3">
                {alerts.map((a) => {
                  const pill = EMAIL_PILL[a.emailStatus];
                  return (
                    <li key={a._id} className={`rounded-2xl border border-[var(--color-card-border)] p-3 sm:p-4 ${a.resolved ? "opacity-60" : ""}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--color-text)]">
                            {a.teacherName || "Unknown teacher"}
                            <span className={`ml-2 text-xs align-middle ${a.reason === "no_show" ? "badge-red" : "badge-yellow"}`}>
                              {a.reason === "no_show" ? "Missed class" : "Wrong section"}
                            </span>
                          </p>
                          <p className="text-sm">
                            {a.classTitle}
                            {a.subjectName ? ` · ${a.subjectName}` : ""}
                          </p>
                          <p className="text-xs text-[var(--color-muted)] mt-0.5">
                            {a.reason === "no_show" ? "Scheduled" : "Attempted"} {when(a.scheduledAt)}
                            {a.assignedTeacherName ? ` · assigned to ${a.assignedTeacherName}` : ""}
                          </p>
                          <p className="text-xs text-[var(--color-muted)] mt-1">{a.detail}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <span className={`${pill.cls} inline-flex items-center gap-1`} title={a.emailError || (a.emailedTo?.length ? `Sent to ${a.emailedTo.join(", ")}` : "")}>
                            {a.emailStatus === "sent" ? <Mail size={12} /> : <MailWarning size={12} />} {pill.text}
                          </span>
                          <div className="flex gap-2">
                            {(a.emailStatus === "failed" || a.emailStatus === "skipped") && (
                              <button type="button" className="btn btn-secondary !py-1 !px-3 text-xs" onClick={() => void act(a._id, "resend")}>
                                Resend email
                              </button>
                            )}
                            {!a.resolved && (
                              <button type="button" className="btn btn-ghost !py-1 !px-3 text-xs" onClick={() => void act(a._id, "resolve")}>
                                Mark handled
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
