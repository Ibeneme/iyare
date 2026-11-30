import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Landmark,
  Loader2,
  Ban,
  Receipt,
  Send,
  UploadCloud,
  Users2,
  X,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../store";
import { fetchWards } from "../../../store/features/wards/wards.slice";
import { fetchActiveBankAccounts } from "../../../store/features/payments/bankAccounts.slice";
import { fetchPaymentMethods } from "../../../store/features/platform/platformSettings.slice";
import {
  fetchMyManualPayments,
  submitManualPayment,
} from "../../../store/features/payments/manualPayments.slice";
import type { Currency } from "../../../store/models";
import useAuth from "../../../hooks/useAuth";
import { PATHS } from "../../../routes/paths";
import {
  EmptyState,
  PageHeader,
  Panel,
  Select,
  StatusPill,
} from "../../../components/ui";
import { day, money, personName } from "../../../lib/format";
import ReceiptList, { fileSize } from "./ReceiptList";

// Keep in step with server/src/middlewares/upload.middleware.js
const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const ACCEPT_ATTR =
  ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";

interface FileWithPreview {
  file: File;
  previewUrl: string;
  isPdf: boolean;
}

/** Sent by /app/transactions so the parent doesn't re-pick children or re-type the amount. */
interface BankTransferLocationState {
  studentIds?: string[];
  amount?: number;
  currency?: Currency;
}

const extractStudentId = (entry: unknown): string => {
  if (typeof entry === "string") return entry;
  if (entry && typeof entry === "object" && "_id" in entry) {
    return String((entry as { _id?: unknown })._id ?? "");
  }
  return "";
};

/** Parent only: transfer to the school's account, then upload the receipt(s) for review. */
export default function BankTransferPage() {
  const dispatch = useAppDispatch();
  const navState =
    (useLocation().state as BankTransferLocationState | null) ?? null;
  const paymentMethods = useAppSelector((s) => s.platform.paymentMethods);
  // Unknown (still loading) counts as available; the server refuses the upload if it is switched off.
  const transferEnabled = paymentMethods ? paymentMethods.bankTransfer : true;
  const cardEnabled = paymentMethods ? paymentMethods.paystack : false;
  const { can } = useAuth();
  const canSubmit = can("submit_bank_transfer");

  const wards = useAppSelector((s) => s.wards.items);
  const wardsStatus = useAppSelector((s) => s.wards.status);
  const accounts = useAppSelector((s) => s.bankAccounts.active);
  const accountsStatus = useAppSelector((s) => s.bankAccounts.status);
  const {
    mine,
    submitting,
    status: historyStatus,
  } = useAppSelector((s) => s.manualPayments);

  const pendingStudentIds = useMemo(() => {
    const ids = new Set<string>();
    for (const payment of mine) {
      if (payment.status === "pending" && Array.isArray(payment.studentIds)) {
        for (const student of payment.studentIds) {
          const id = extractStudentId(student);
          if (id) ids.add(id);
        }
      }
    }
    return ids;
  }, [mine]);

  const [showPaymentForm, setShowPaymentForm] = useState(
    Boolean(navState?.studentIds?.length),
  );
  const [picked, setPicked] = useState<string[]>(navState?.studentIds ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [previewTarget, setPreviewTarget] = useState<FileWithPreview | null>(
    null,
  );
  const [bankAccountId, setBankAccountId] = useState("");
  const [amount, setAmount] = useState(
    navState?.amount ? String(navState.amount) : "",
  );
  const [currency, setCurrency] = useState<Currency>(
    navState?.currency ?? "NGN",
  );
  const [note, setNote] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const paymentFormRef = useRef<HTMLDivElement>(null);

  const fileItems: FileWithPreview[] = useMemo(
    () =>
      files.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
        isPdf:
          file.type === "application/pdf" ||
          file.name.toLowerCase().endsWith(".pdf"),
      })),
    [files],
  );

  useEffect(() => {
    return () => {
      fileItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [fileItems]);

  useEffect(() => {
    if (!previewTarget) return;
    const updated = fileItems.find(
      (item) =>
        item.file.name === previewTarget.file.name &&
        item.file.size === previewTarget.file.size,
    );
    if (!updated) {
      setPreviewTarget(null);
    } else if (updated.previewUrl !== previewTarget.previewUrl) {
      setPreviewTarget(updated);
    }
  }, [fileItems, previewTarget]);

  useEffect(() => {
    if (!canSubmit) return; // the route guard already blocks others; never call parent APIs as anyone else
    dispatch(fetchWards());
    dispatch(fetchActiveBankAccounts());
    dispatch(fetchMyManualPayments());
    dispatch(fetchPaymentMethods());
  }, [dispatch, canSubmit]);

  // Pre-select the only account so the parent doesn't have to.
  useEffect(() => {
    if (accounts.length === 1) setBankAccountId(accounts[0]._id);
  }, [accounts]);

  const selectableIds = useMemo(
    () => wards.map((w) => w._id).filter((id) => !pendingStudentIds.has(id)),
    [wards, pendingStudentIds],
  );

  useEffect(() => {
    if (wards.length) {
      setPicked((p) => p.filter((id) => selectableIds.includes(id)));
    }
  }, [wards.length, selectableIds]);

  const allSelected =
    selectableIds.length > 0 && picked.length === selectableIds.length;

  const selectedChildNames = useMemo(
    () =>
      wards
        .filter((w) => picked.includes(w._id))
        .map((w) => `${w.firstName} ${w.lastName}`.trim())
        .filter(Boolean),
    [wards, picked],
  );

  const openPaymentForm = () => {
    setShowPaymentForm(true);
    requestAnimationFrame(() => {
      paymentFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const toggleChild = (id: string) => {
    if (pendingStudentIds.has(id)) return;
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const toggleAll = () => {
    if (!selectableIds.length) return;
    setPicked(allSelected ? [] : selectableIds);
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      setTimeout(() => setCopied((c) => (c === value ? null : c)), 1500);
    } catch {
      toast.error("Couldn't copy. Please copy it manually.");
    }
  };

  /** Validates and adds files, keeping the existing selection and skipping duplicates. */
  const addFiles = (list: FileList | File[] | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    const next = [...files];
    for (const f of incoming) {
      if (!ACCEPTED.includes(f.type)) {
        toast.error(`${f.name}: only PDF, JPG, PNG or WEBP files`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        toast.error(`${f.name} is larger than ${fileSize(MAX_BYTES)}`);
        continue;
      }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (next.length >= MAX_FILES) {
        toast.error(`You can attach up to ${MAX_FILES} receipts`);
        break;
      }
      next.push(f);
    }
    setFiles(next);
  };

  const onFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = ""; // allow picking the same file again after removing it
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    addFiles(e.dataTransfer.files);
  };

  const removeFile = (i: number) =>
    setFiles((f) => f.filter((_, idx) => idx !== i));

  const reset = () => {
    setPicked([]);
    setFiles([]);
    setPreviewTarget(null);
    setAmount("");
    setNote("");
    if (accounts.length !== 1) setBankAccountId("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const eligiblePicked = picked.filter((id) => !pendingStudentIds.has(id));
    if (!eligiblePicked.length) {
      return toast.error(
        "Select at least one child not already awaiting review",
      );
    }
    if (!files.length) return toast.error("Attach at least one receipt");
    const parsedAmount = amount.trim() ? Number(amount) : undefined;
    if (
      parsedAmount !== undefined &&
      (!Number.isFinite(parsedAmount) || parsedAmount <= 0)
    ) {
      return toast.error("Enter a valid amount, or leave it blank");
    }
    const r = await dispatch(
      submitManualPayment({
        studentIds: eligiblePicked,
        receipts: files,
        bankAccountId: bankAccountId || undefined,
        amount: parsedAmount,
        currency,
        note: note.trim() || undefined,
      }),
    );
    if (submitManualPayment.fulfilled.match(r)) {
      toast.success("Receipt submitted. We'll confirm it shortly.");
      reset();
      setShowPaymentForm(false);
      dispatch(fetchWards()); // children now show "Pending"
      dispatch(fetchMyManualPayments());
    } else {
      toast.error(String(r.payload ?? "Could not submit your receipt"));
    }
  };

  if (!canSubmit) return null;

  return (
    <div className="page">
      <PageHeader
        eyebrow="Billing"
        title="Pay by bank transfer"
        highlight="bank transfer"
        subtitle="Transfer to one of the accounts below using your child's name as the narration, then upload your receipt."
        actions={
          cardEnabled ? (
            <Link to={PATHS.transactions} className="btn btn-secondary btn-sm">
              Pay with Paystack instead
            </Link>
          ) : undefined
        }
      />

      {!transferEnabled && (
        <Panel>
          <EmptyState
            icon={Ban}
            title="Direct bank transfer is switched off"
            text="The school isn't accepting bank transfers right now. Transfers you've already submitted are still being reviewed below."
            action={
              cardEnabled ? (
                <Link
                  to={PATHS.transactions}
                  className="btn btn-primary btn-sm"
                >
                  Pay with Paystack
                </Link>
              ) : undefined
            }
          />
        </Panel>
      )}

      {transferEnabled && (
        <>
          {/* 1. Where to pay */}
          <Panel
            variant="binder"
            title="1. Transfer to"
            subtitle="Important: Always enter your child's name as the transfer narration / remark so we can match your payment quickly."
          >
            <div className="mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-[var(--color-primary)] flex items-start gap-2">
              <AlertCircle
                size={15}
                className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                <strong>Use your child&apos;s name as narration:</strong>{" "}
                {selectedChildNames.length > 0
                  ? `Include "${selectedChildNames.join(", ")}" in your bank transfer narration/description.`
                  : "Include the child's full name in your bank transfer narration/description when making the payment."}
              </span>
            </div>

            {accountsStatus === "loading" && !accounts.length ? (
              <div className="flex justify-center py-6">
                <Loader2 className="animate-spin" />
              </div>
            ) : accounts.length === 0 ? (
              <EmptyState
                icon={Landmark}
                title="No bank account available yet"
                text="The school hasn't added its bank details. Please check back soon or pay by card."
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {accounts.map((a) => (
                  <li
                    key={a._id}
                    className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-surface)] p-4 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                      <Landmark size={14} aria-hidden="true" /> {a.bankName}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xl font-bold tracking-wider text-[var(--color-primary)]">
                        {a.accountNumber}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => copy(a.accountNumber)}
                        aria-label={`Copy account number ${a.accountNumber}`}
                      >
                        {copied === a.accountNumber ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                        {copied === a.accountNumber ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <p className="text-sm text-[var(--color-primary)]">
                      {a.accountName}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {/* 2. Your bank transfers comes next by default, with a CTA to open "2. Tell us what you paid for" */}
          <div ref={paymentFormRef}>
            {!showPaymentForm ? (
              <Panel
                title="Your bank transfers"
                subtitle="We usually confirm transfers within one working day."
                actions={
                  <button
                    type="button"
                    onClick={openPaymentForm}
                    className="btn btn-primary btn-sm"
                  >
                    <Send size={14} />
                    <span>Tell us what you paid for</span>
                  </button>
                }
              >
                {historyStatus === "loading" && !mine.length ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="animate-spin" />
                  </div>
                ) : mine.length === 0 ? (
                  <EmptyState
                    icon={Receipt}
                    title="No transfers submitted yet"
                    text="We usually confirm transfers within one working day. Click below to tell us what you paid for."
                    action={
                      <button
                        type="button"
                        onClick={openPaymentForm}
                        className="btn btn-primary btn-sm"
                      >
                        Tell us what you paid for
                      </button>
                    }
                  />
                ) : (
                  <ul className="space-y-3">
                    {mine.map((p) => (
                      <li
                        key={p._id}
                        className="rounded-2xl border border-[var(--color-card-border)] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-[var(--color-primary)]">
                              {p.studentIds
                                .map(personName)
                                .filter(Boolean)
                                .join(", ") || "Children"}
                            </p>
                            <p className="text-xs text-[var(--color-muted)]">
                              Submitted {day(p.createdAt)}
                              {p.amount != null &&
                                ` · ${money(p.amount, p.currency)}`}
                              {p.bankAccountSnapshot?.bankName &&
                                ` · to ${p.bankAccountSnapshot.bankName}`}
                            </p>
                          </div>
                          <StatusPill
                            status={p.status}
                            label={
                              p.status === "pending"
                                ? "Awaiting review"
                                : undefined
                            }
                          />
                        </div>
                        {p.status === "rejected" && p.reviewNote && (
                          <p className="text-sm rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 px-3 py-2">
                            <strong>Reason:</strong> {p.reviewNote}
                          </p>
                        )}
                        {p.status === "approved" && p.reviewedAt && (
                          <p className="text-xs text-[var(--color-muted)]">
                            Confirmed {day(p.reviewedAt)}
                            {p.durationDays
                              ? ` · covers ${p.durationDays} days`
                              : ""}
                          </p>
                        )}
                        <ReceiptList receipts={p.receipts} />
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            ) : (
              <Panel
                title="2. Tell us what you paid for"
                subtitle="Pick the children this transfer covers (using their name as narration) and attach your receipt."
                actions={
                  <button
                    type="button"
                    onClick={() => setShowPaymentForm(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    <ArrowLeft size={14} />
                    <span>Your bank transfers</span>
                  </button>
                }
              >
                {wardsStatus === "loading" && !wards.length ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="animate-spin" />
                  </div>
                ) : wards.length === 0 ? (
                  <EmptyState
                    icon={Users2}
                    title="Add a child first"
                    text="Once a child is added, you can pay for their lessons here."
                    action={
                      <Link
                        to={PATHS.wardNew}
                        className="btn btn-primary btn-sm"
                      >
                        Add a child
                      </Link>
                    }
                  />
                ) : (
                  <form onSubmit={submit} className="space-y-5">
                    {/* Children */}
                    <fieldset className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <legend className="form-label !mb-0">
                          Children ({picked.length} of {selectableIds.length}{" "}
                          eligible selected)
                        </legend>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={toggleAll}
                          disabled={!selectableIds.length}
                          aria-pressed={allSelected}
                        >
                          <CheckCheck size={14} />{" "}
                          {allSelected ? "Clear all" : "Select all eligible"}
                        </button>
                      </div>

                      <p className="text-xs text-[var(--color-muted)]">
                        Please make sure you used{" "}
                        <strong className="text-[var(--color-primary)]">
                          {selectedChildNames.length > 0
                            ? selectedChildNames.join(", ")
                            : "the selected child's name"}
                        </strong>{" "}
                        as the transfer narration on your bank app.
                      </p>

                      {pendingStudentIds.size > 0 && (
                        <p className="text-xs text-[var(--color-muted)]">
                          Children with a transfer currently awaiting review
                          cannot have another payment submitted until that
                          review is completed.
                        </p>
                      )}

                      <ul className="grid gap-2 sm:grid-cols-2">
                        {wards.map((w) => {
                          const isAwaitingReview = pendingStudentIds.has(w._id);
                          const on =
                            !isAwaitingReview && picked.includes(w._id);
                          return (
                            <li key={w._id}>
                              <label
                                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                                  isAwaitingReview
                                    ? "border-[var(--color-card-border)] bg-[var(--row-bg)]/60 opacity-65 cursor-not-allowed"
                                    : on
                                      ? "border-emerald-600/60 dark:border-emerald-400/60 bg-[var(--lp-green-soft)] dark:bg-emerald-950/60 cursor-pointer"
                                      : "border-[var(--color-card-border)] bg-[var(--color-card)] hover:bg-[var(--row-bg)]/50 cursor-pointer"
                                } text-[var(--color-primary)]`}
                              >
                                <input
                                  type="checkbox"
                                  checked={on}
                                  disabled={isAwaitingReview}
                                  onChange={() => toggleChild(w._id)}
                                  className="accent-emerald-600 dark:accent-emerald-400"
                                />
                                <span className="flex-1 min-w-0 font-medium truncate">
                                  {w.firstName} {w.lastName}
                                </span>
                                {isAwaitingReview ? (
                                  <StatusPill
                                    status="pending"
                                    label="Awaiting review"
                                  />
                                ) : (
                                  <StatusPill
                                    status={
                                      w.enrollmentStatus ?? "not_enrolled"
                                    }
                                  />
                                )}
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </fieldset>

                    {/* Details */}
                    <div className="grid gap-4 md:grid-cols-3">
                      {accounts.length > 1 && (
                        <label className="md:col-span-1">
                          <span className="form-label">Paid into</span>
                          <Select
                            value={bankAccountId}
                            onChange={(e) => setBankAccountId(e.target.value)}
                            aria-label="Account you paid into"
                          >
                            <option value="">Not sure</option>
                            {accounts.map((a) => (
                              <option key={a._id} value={a._id}>
                                {a.bankName} · {a.accountNumber}
                              </option>
                            ))}
                          </Select>
                        </label>
                      )}
                      <label>
                        <span className="form-label">
                          Amount sent (optional)
                        </span>
                        <input
                          className="form-input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.01"
                          placeholder="e.g. 25000"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                        />
                      </label>
                      <label>
                        <span className="form-label">Currency</span>
                        <Select
                          value={currency}
                          onChange={(e) =>
                            setCurrency(e.target.value as Currency)
                          }
                          aria-label="Currency"
                        >
                          <option value="NGN">NGN (₦)</option>
                          <option value="USD">USD ($)</option>
                        </Select>
                      </label>
                      <label className="md:col-span-3">
                        <span className="form-label">
                          Note for the school (optional)
                        </span>
                        <textarea
                          className="form-input min-h-[80px]"
                          maxLength={500}
                          placeholder={
                            selectedChildNames.length > 0
                              ? `e.g. Narration used: ${selectedChildNames.join(", ")}; paid from sender account…`
                              : "e.g. Narration used: Child's full name; paid from sender account…"
                          }
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </label>
                    </div>

                    {/* Receipts */}
                    <div className="space-y-2">
                      <span className="form-label">
                        Receipts ({files.length}/{MAX_FILES})
                      </span>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => fileInput.current?.click()}
                        onKeyDown={(e) =>
                          (e.key === "Enter" || e.key === " ") &&
                          fileInput.current?.click()
                        }
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={onDrop}
                        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center cursor-pointer transition-colors ${
                          dragOver
                            ? "border-emerald-600 bg-[var(--lp-green-soft)] dark:bg-emerald-950/50"
                            : "border-[var(--color-card-border)] bg-[var(--color-surface)] hover:border-emerald-600/50"
                        }`}
                      >
                        <UploadCloud
                          size={26}
                          className="text-[var(--color-muted)]"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-medium text-[var(--color-primary)]">
                          Drop receipts here or click to browse
                        </p>
                        <p className="text-xs text-[var(--color-muted)]">
                          PDF, JPG, PNG or WEBP · up to {fileSize(MAX_BYTES)}{" "}
                          each · max {MAX_FILES} files
                        </p>
                        <input
                          ref={fileInput}
                          type="file"
                          multiple
                          accept={ACCEPT_ATTR}
                          className="hidden"
                          onChange={onFileInput}
                        />
                      </div>

                      {fileItems.length > 0 && (
                        <ul className="space-y-2">
                          {fileItems.map((item, i) => {
                            const { file: f, previewUrl, isPdf } = item;
                            return (
                              <li
                                key={`${f.name}-${f.size}`}
                                className="flex items-center gap-3 rounded-xl border border-[var(--color-card-border)] bg-[var(--color-card)] px-3 py-2 text-xs"
                              >
                                <button
                                  type="button"
                                  onClick={() => setPreviewTarget(item)}
                                  className="w-10 h-10 rounded-lg border border-[var(--color-card-border)] bg-[var(--color-surface)] overflow-hidden grid place-items-center shrink-0 hover:border-emerald-500/60 transition-colors"
                                  aria-label={`Preview ${f.name}`}
                                >
                                  {isPdf ? (
                                    <FileText
                                      size={16}
                                      className="text-red-500"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <img
                                      src={previewUrl}
                                      alt={f.name}
                                      decoding="async"
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </button>

                                <div className="flex-1 min-w-0">
                                  <p className="truncate font-medium text-[var(--color-primary)]">
                                    {f.name}
                                  </p>
                                  <p className="text-[11px] text-[var(--color-muted)] inline-flex items-center gap-1.5">
                                    <span>
                                      {isPdf ? "PDF Document" : "Image Receipt"}
                                    </span>
                                    <span>·</span>
                                    <span>{fileSize(f.size)}</span>
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm !py-1 !px-2.5 text-xs inline-flex items-center gap-1"
                                  onClick={() => setPreviewTarget(item)}
                                  aria-label={`Open preview for ${f.name}`}
                                >
                                  <Eye size={13} />
                                  <span>Preview</span>
                                </button>

                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm !px-2"
                                  onClick={() => removeFile(i)}
                                  aria-label={`Remove ${f.name}`}
                                >
                                  <X size={14} />
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={
                          submitting ||
                          !picked.length ||
                          !files.length ||
                          accounts.length === 0 ||
                          !selectableIds.length
                        }
                      >
                        {submitting ? (
                          <Loader2 className="animate-spin" size={16} />
                        ) : (
                          <Send size={16} />
                        )}
                        {submitting ? "Uploading…" : "Submit for review"}
                      </button>
                    </div>
                  </form>
                )}
              </Panel>
            )}
          </div>
        </>
      )}

      {/* Photo / PDF Preview Modal */}
      {previewTarget && (
        <div
          className="fixed inset-0 z-[110] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewTarget(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] text-[var(--color-primary)] shadow-[var(--shadow-elevated)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[var(--color-card-border)] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {previewTarget.isPdf ? (
                  <FileText size={18} className="text-red-500 shrink-0" />
                ) : (
                  <ImageIcon size={18} className="text-emerald-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {previewTarget.file.name}
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    {previewTarget.isPdf ? "PDF Document" : "Image"} ·{" "}
                    {fileSize(previewTarget.file.size)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewTarget.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm !py-1.5 !px-2.5 text-xs inline-flex items-center gap-1"
                >
                  <ExternalLink size={13} />
                  <span>Open</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewTarget(null)}
                  aria-label="Close preview"
                  className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--row-bg)] transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-[var(--color-surface)] p-4 flex items-center justify-center min-h-[320px]">
              {previewTarget.isPdf ? (
                <iframe
                  src={previewTarget.previewUrl}
                  title={previewTarget.file.name}
                  className="w-full h-[65vh] rounded-xl border border-[var(--color-card-border)] bg-white"
                />
              ) : (
                <img
                  src={previewTarget.previewUrl}
                  alt={previewTarget.file.name}
                  decoding="async"
                  className="max-h-[70vh] max-w-full w-auto h-auto rounded-xl object-contain border border-[var(--color-card-border)] bg-[var(--color-card)]"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
