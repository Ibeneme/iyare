import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Receipt,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../store";
import {
  approveManualPayment,
  fetchManualPaymentQueue,
  rejectManualPayment,
  type ManualPaymentFilter,
} from "../../../store/features/payments/manualPayments.slice";
import type { ManualPayment } from "../../../store/models";
import useAuth from "../../../hooks/useAuth";
import { EmptyState, PageHeader, Panel, StatusPill } from "../../../components/ui";
import { day, money, personName } from "../../../lib/format";
import ReceiptList from "../payments/ReceiptList";

const FILTERS: { value: ManualPaymentFilter; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

// Optional subscription length on approval. Empty = enrolled with no automatic expiry.
const DURATIONS = [
  { value: "", label: "No end date" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "180", label: "180 days" },
  { value: "365", label: "1 year" },
];

type Dialog = { kind: "approve" | "reject"; payment: ManualPayment } | null;
type StudentRef = Exclude<ManualPayment["studentIds"][number], string>;
type ParentRef = Exclude<ManualPayment["parentId"], string>;

const parentOf = (p: ManualPayment): ParentRef | null =>
  typeof p.parentId === "object" && p.parentId ? p.parentId : null;
const studentsOf = (p: ManualPayment): StudentRef[] =>
  p.studentIds.filter((s): s is StudentRef => typeof s === "object" && !!s);

/** Admin only: review bank-transfer receipts and enroll the children on approval. */
export default function PaymentApprovalsPage() {
  const dispatch = useAppDispatch();
  const { can } = useAuth();
  const allowed = can("review_payments");
  const { queue, total, counts, status, queueFilter, reviewingId } = useAppSelector(
    (s) => s.manualPayments,
  );

  const [filter, setFilter] = useState<ManualPaymentFilter>(queueFilter);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [confirmStep, setConfirmStep] = useState(false);
  const [duration, setDuration] = useState("");
  const [text, setText] = useState("");

  useEffect(() => {
    if (allowed) dispatch(fetchManualPaymentQueue({ status: filter }));
  }, [dispatch, allowed, filter]);

  const open = (kind: "approve" | "reject", payment: ManualPayment) => {
    setDuration("");
    setText("");
    setConfirmStep(false);
    setDialog({ kind, payment });
  };

  const close = () => {
    if (reviewingId) return;
    setDialog(null);
    setConfirmStep(false);
  };

  const proceedToConfirmation = () => {
    if (!dialog) return;
    if (dialog.kind === "reject" && !text.trim()) {
      return toast.error("Tell the parent why");
    }
    setConfirmStep(true);
  };

  const confirmDialog = async () => {
    if (!dialog) return;
    const { kind, payment } = dialog;
    if (kind === "reject") {
      if (!text.trim()) return toast.error("Tell the parent why");
      const r = await dispatch(
        rejectManualPayment({ id: payment._id, reason: text.trim() }),
      );
      if (rejectManualPayment.fulfilled.match(r)) {
        toast.success("Payment rejected. The parent has been notified.");
        setDialog(null);
        setConfirmStep(false);
      } else {
        toast.error(String(r.payload));
      }
      return;
    }

    const r = await dispatch(
      approveManualPayment({
        id: payment._id,
        durationDays: duration ? Number(duration) : undefined,
        note: text.trim() || undefined,
      }),
    );
    if (approveManualPayment.fulfilled.match(r)) {
      const n = studentsOf(payment).length || payment.studentIds.length;
      toast.success(`Approved. ${n} student${n === 1 ? "" : "s"} enrolled.`);
      setDialog(null);
      setConfirmStep(false);
    } else {
      toast.error(String(r.payload));
    }
  };

  if (!allowed) return null;

  const dialogStudents = dialog ? studentsOf(dialog.payment) : [];
  const dialogStudentCount = dialog
    ? dialogStudents.length || dialog.payment.studentIds.length
    : 0;
  const dialogDurationLabel =
    DURATIONS.find((d) => d.value === duration)?.label ?? "No end date";

  return (
    <div className="page">
      <PageHeader
        eyebrow="Admin"
        title="Payment approvals"
        highlight="approvals"
        subtitle="Verify each receipt against your bank statement and narration before enrolling."
      />

      <Panel
        title={`${FILTERS.find((f) => f.value === filter)?.label} payments`}
        subtitle={filter === "pending" ? "Oldest first." : `${total} in total.`}
        actions={
          <div
            role="tablist"
            aria-label="Filter by status"
            className="inline-flex flex-wrap rounded-full border border-[var(--color-card-border)] bg-[var(--color-card)] p-1"
          >
            {FILTERS.map((f) => (
              <button
                key={f.value}
                role="tab"
                aria-selected={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                  filter === f.value
                    ? "bg-[var(--lp-green-deep)] dark:bg-emerald-600 text-white"
                    : "text-[var(--color-muted)] hover:text-[var(--color-primary)]"
                }`}
              >
                {f.label}
                {f.value !== "all" && counts[f.value] ? ` (${counts[f.value]})` : ""}
              </button>
            ))}
          </div>
        }
      >
        {status === "loading" && !queue.length ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin" />
          </div>
        ) : queue.length === 0 ? (
          <EmptyState
            icon={filter === "pending" ? BadgeCheck : Receipt}
            title={filter === "pending" ? "All caught up" : "Nothing here"}
            text={
              filter === "pending"
                ? "No bank transfers are waiting for review."
                : undefined
            }
          />
        ) : (
          <ul className="space-y-4">
            {queue.map((p) => {
              const parent = parentOf(p);
              const students = studentsOf(p);
              const busy = reviewingId === p._id;
              const childCount = students.length || p.studentIds.length;

              return (
                <li
                  key={p._id}
                  className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] p-4 sm:p-5 space-y-4"
                >
                  {/* Top Bar: Payer + Amount & Status */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--color-card-border)]">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-bold text-[var(--color-primary)]">
                          {personName(parent) || "Unknown parent"}
                        </p>
                        <StatusPill status={p.status} />
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
                        {parent?.email && (
                          <a
                            href={`mailto:${parent.email}`}
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <Mail size={12} /> {parent.email}
                          </a>
                        )}
                        {parent?.phoneNumber && (
                          <a
                            href={`tel:${parent.phoneNumber}`}
                            className="inline-flex items-center gap-1 hover:underline"
                          >
                            <Phone size={12} /> {parent.phoneNumber}
                          </a>
                        )}
                        <span>Submitted {day(p.createdAt)}</span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <span className="text-[11px] uppercase tracking-wider text-[var(--color-muted)] block">
                        Declared amount
                      </span>
                      <p className="text-xl font-bold text-[var(--color-primary)]">
                        {p.amount != null
                          ? money(p.amount, p.currency)
                          : "Amount not stated"}
                      </p>
                    </div>
                  </div>

                  {/* Two-Column Split Layout: Left = Receipts & Proof, Right = Children & Transfer Metadata */}
                  <div className="grid gap-4 lg:grid-cols-12 items-start">
                    {/* Receipts Column */}
                    <div className="lg:col-span-7 rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-surface)] p-3.5 sm:p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] inline-flex items-center gap-1.5">
                          <Receipt size={13} /> Receipts ({p.receipts.length})
                        </p>
                        <span className="text-[11px] text-[var(--color-muted)]">
                          Click to inspect full receipt
                        </span>
                      </div>
                      <ReceiptList receipts={p.receipts} thumbnails />
                    </div>

                    {/* Children & Transfer Details Column */}
                    <div className="lg:col-span-5 rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-surface)] p-3.5 sm:p-4 space-y-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] inline-flex items-center gap-1.5 mb-2">
                          <Users size={13} /> Children to enroll ({childCount})
                        </p>
                        <ul className="space-y-1.5">
                          {students.map((s) => (
                            <li
                              key={s._id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-card-border)] bg-[var(--color-card)] px-3 py-2 text-sm"
                            >
                              <span className="font-medium truncate">
                                {s.firstName} {s.lastName}
                                {typeof s.gradeId === "object" &&
                                  s.gradeId?.title && (
                                    <span className="text-xs text-[var(--color-muted)]">
                                      {" "}
                                      · {s.gradeId.title}
                                    </span>
                                  )}
                              </span>
                              <StatusPill
                                status={s.enrollmentStatus ?? "not_enrolled"}
                              />
                            </li>
                          ))}
                        </ul>
                      </div>

                      <dl className="space-y-2.5 text-sm pt-2 border-t border-[var(--color-card-border)]">
                        <div>
                          <dt className="text-xs text-[var(--color-muted)]">
                            Paid into
                          </dt>
                          <dd className="font-medium mt-0.5">
                            {p.bankAccountSnapshot?.bankName
                              ? `${p.bankAccountSnapshot.bankName} · ${p.bankAccountSnapshot.accountNumber}`
                              : "Not specified"}
                          </dd>
                        </div>

                        {p.payerNote && (
                          <div>
                            <dt className="text-xs text-[var(--color-muted)]">
                              Parent&apos;s note / narration info
                            </dt>
                            <dd className="mt-0.5 whitespace-pre-line rounded-xl bg-[var(--color-card)] border border-[var(--color-card-border)] px-3 py-2 text-xs sm:text-sm">
                              {p.payerNote}
                            </dd>
                          </div>
                        )}

                        {p.status !== "pending" && (
                          <div className="pt-1">
                            <dt className="text-xs text-[var(--color-muted)]">
                              {p.status === "approved" ? "Approved" : "Rejected"}{" "}
                              {day(p.reviewedAt)}
                              {personName(p.reviewedBy) &&
                                ` by ${personName(p.reviewedBy)}`}
                            </dt>
                            {p.reviewNote && (
                              <dd className="mt-0.5 text-xs sm:text-sm">
                                {p.reviewNote}
                              </dd>
                            )}
                            {p.durationDays && (
                              <dd className="mt-0.5 text-xs text-[var(--color-muted)]">
                                Covers {p.durationDays} days
                              </dd>
                            )}
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>

                  {p.status === "pending" && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-card-border)]">
                      <span className="text-xs text-[var(--color-muted)]">
                        Confirm bank credit before approving enrollment.
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => open("reject", p)}
                          disabled={busy}
                        >
                          <XCircle size={14} /> Reject
                        </button>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => open("approve", p)}
                          disabled={busy}
                        >
                          {busy ? (
                            <Loader2 className="animate-spin" size={14} />
                          ) : (
                            <CheckCircle2 size={14} />
                          )}{" "}
                          Approve &amp; enroll
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {/* Review & Confirmation Modal */}
      {dialog && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={close}
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-title"
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[var(--color-card-border)] bg-[var(--color-card)] text-[var(--color-primary)] p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span
                  className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 mt-0.5 ${
                    dialog.kind === "reject"
                      ? "bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                      : "bg-[var(--row-bg)] text-[var(--color-primary)]"
                  }`}
                >
                  {dialog.kind === "reject" ? (
                    <AlertTriangle size={18} />
                  ) : (
                    <ShieldCheck size={18} />
                  )}
                </span>
                <div>
                  <h3 id="review-title" className="text-lg font-bold leading-snug">
                    {confirmStep
                      ? dialog.kind === "approve"
                        ? "Confirm enrollment approval?"
                        : "Confirm payment rejection?"
                      : dialog.kind === "approve"
                        ? "Approve payment?"
                        : "Reject payment?"}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--color-muted)] mt-1">
                    {dialog.kind === "approve"
                      ? `${
                          dialogStudents.map((s) => s.firstName).join(", ") ||
                          "These children"
                        } will be enrolled straight away.`
                      : "The parent will see your reason and can submit a new receipt."}
                  </p>
                </div>
              </div>
              <button
                className="p-2 rounded-full hover:bg-[var(--color-surface)]"
                onClick={close}
                disabled={!!reviewingId}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {!confirmStep ? (
              <>
                {dialog.kind === "approve" && (
                  <label className="block">
                    <span className="form-label">Subscription length</span>
                    <select
                      className="form-select form-input"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                    >
                      {DURATIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-[var(--color-muted)]">
                      With a length set, access lapses like a card payment would.
                    </span>
                  </label>
                )}

                <label className="block">
                  <span className="form-label">
                    {dialog.kind === "approve"
                      ? "Internal note (optional)"
                      : "Reason for the parent"}
                  </span>
                  <textarea
                    className="form-input min-h-[80px]"
                    maxLength={500}
                    required={dialog.kind === "reject"}
                    placeholder={
                      dialog.kind === "reject"
                        ? "e.g. We couldn't find this transfer on our statement."
                        : ""
                    }
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    className="btn btn-secondary"
                    onClick={close}
                    disabled={!!reviewingId}
                  >
                    Cancel
                  </button>
                  <button
                    className={`btn ${
                      dialog.kind === "approve" ? "btn-primary" : "btn-danger"
                    }`}
                    onClick={proceedToConfirmation}
                    disabled={!!reviewingId}
                  >
                    {dialog.kind === "approve"
                      ? "Review & approve"
                      : "Review & reject"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-surface)] p-4 space-y-2 text-xs sm:text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--color-muted)]">Parent</span>
                    <span className="font-medium text-right">
                      {personName(parentOf(dialog.payment)) || "Unknown parent"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--color-muted)]">
                      Children ({dialogStudentCount})
                    </span>
                    <span className="font-medium text-right">
                      {dialogStudents
                        .map((s) => `${s.firstName} ${s.lastName}`.trim())
                        .join(", ") || `${dialogStudentCount} child(ren)`}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--color-muted)]">Amount</span>
                    <span className="font-semibold text-right">
                      {dialog.payment.amount != null
                        ? money(dialog.payment.amount, dialog.payment.currency)
                        : "Not stated"}
                    </span>
                  </div>
                  {dialog.kind === "approve" ? (
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--color-muted)]">Duration</span>
                      <span className="font-medium text-right">
                        {dialogDurationLabel}
                      </span>
                    </div>
                  ) : (
                    <div className="pt-1 border-t border-[var(--color-card-border)]">
                      <span className="text-[var(--color-muted)] block text-xs">
                        Reason sent to parent
                      </span>
                      <p className="font-medium mt-0.5 break-words">
                        {text.trim()}
                      </p>
                    </div>
                  )}
                  {dialog.kind === "approve" && text.trim() && (
                    <div className="pt-1 border-t border-[var(--color-card-border)]">
                      <span className="text-[var(--color-muted)] block text-xs">
                        Internal note
                      </span>
                      <p className="mt-0.5 break-words">{text.trim()}</p>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center gap-2 pt-1">
                  <button
                    className="btn btn-ghost inline-flex items-center gap-1"
                    onClick={() => setConfirmStep(false)}
                    disabled={!!reviewingId}
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  <div className="flex gap-2">
                    <button
                      className="btn btn-secondary"
                      onClick={close}
                      disabled={!!reviewingId}
                    >
                      Cancel
                    </button>
                    <button
                      className={`btn ${
                        dialog.kind === "approve" ? "btn-primary" : "btn-danger"
                      }`}
                      onClick={confirmDialog}
                      disabled={!!reviewingId}
                    >
                      {reviewingId && (
                        <Loader2 className="animate-spin" size={16} />
                      )}
                      {dialog.kind === "approve"
                        ? "Yes, approve & enroll"
                        : "Yes, reject payment"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}