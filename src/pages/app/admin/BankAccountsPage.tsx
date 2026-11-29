import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Check,
  Info,
  Landmark,
  Loader2,
  Pencil,
  Plus,
  Power,
  Trash2,
  X,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppDispatch, useAppSelector } from "../../../store";
import {
  createBankAccounts,
  deleteBankAccount,
  fetchBankAccounts,
  updateBankAccount,
} from "../../../store/features/payments/bankAccounts.slice";
import type { BankAccount, BankAccountInput } from "../../../store/models";
import useAuth from "../../../hooks/useAuth";
import { useConfirm } from "../../../contexts/ConfirmContext";
import {
  EmptyState,
  PageHeader,
  Panel,
  StatusPill,
} from "../../../components/ui";
import PaymentMethodsPanel from "./PaymentMethodsPanel";

const EMPTY: BankAccountInput = {
  bankName: "",
  accountNumber: "",
  accountName: "",
};
const ACCOUNT_NO = /^[A-Za-z0-9]{6,34}$/;
const normalise = (a: BankAccountInput): BankAccountInput => ({
  bankName: a.bankName.trim(),
  accountNumber: a.accountNumber.replace(/[\s-]/g, ""),
  accountName: a.accountName.trim(),
});
const problemWith = (a: BankAccountInput): string | null => {
  if (!a.bankName) return "Bank name is required";
  if (!ACCOUNT_NO.test(a.accountNumber))
    return "Account number must be 6-34 letters or digits";
  if (!a.accountName) return "Account name is required";
  return null;
};

interface ModalState {
  open: boolean;
  title: string;
  message: string;
  infoNote?: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => unknown | Promise<unknown>;
}

const CLOSED_MODAL: ModalState = {
  open: false,
  title: "",
  message: "",
  infoNote: undefined,
  confirmLabel: "Confirm",
  danger: false,
  onConfirm: () => {},
};

/** Admin only: the accounts parents transfer into. */
export default function BankAccountsPage() {
  const dispatch = useAppDispatch();
  const { can } = useAuth();
  const allowed = can("manage_bank_accounts");
  const { confirm } = useConfirm();
  const { items, status } = useAppSelector((s) => s.bankAccounts);

  const [rows, setRows] = useState<BankAccountInput[]>([{ ...EMPTY }]);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<
    (BankAccountInput & { _id: string }) | null
  >(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(CLOSED_MODAL);
  const [modalSubmitting, setModalSubmitting] = useState(false);

  useEffect(() => {
    if (allowed) dispatch(fetchBankAccounts());
  }, [dispatch, allowed]);

  const openConfirmModal = (opts: Omit<ModalState, "open">) => {
    setModal({ ...opts, open: true });
  };

  const closeModal = () => {
    if (modalSubmitting) return;
    setModal(CLOSED_MODAL);
  };

  const runModalConfirm = async () => {
    setModalSubmitting(true);
    try {
      await modal.onConfirm();
      setModal(CLOSED_MODAL);
    } finally {
      setModalSubmitting(false);
    }
  };

  const patchEditing = (patch: Partial<BankAccountInput>) =>
    setEditing((e) => (e ? { ...e, ...patch } : e));

  const setRow = (i: number, patch: Partial<BankAccountInput>) =>
    setRows((r) =>
      r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)),
    );

  const executeCreateAccounts = async (cleaned: BankAccountInput[]) => {
    setSaving(true);
    const r = await dispatch(createBankAccounts(cleaned));
    setSaving(false);
    if (createBankAccounts.fulfilled.match(r)) {
      toast.success(
        cleaned.length === 1
          ? "Bank account added"
          : `${cleaned.length} bank accounts added`,
      );
      setRows([{ ...EMPTY }]);
    } else {
      toast.error(String(r.payload));
    }
  };

  const addAccounts = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = rows.map(normalise);
    for (let i = 0; i < cleaned.length; i++) {
      const p = problemWith(cleaned[i]);
      if (p) return toast.error(rows.length > 1 ? `Account ${i + 1}: ${p}` : p);
    }

    const summary = cleaned
      .map((a) => `${a.bankName} (${a.accountNumber}) — ${a.accountName}`)
      .join(" • ");

    openConfirmModal({
      title:
        cleaned.length === 1
          ? "Add bank account?"
          : `Add ${cleaned.length} bank accounts?`,
      message: summary,
      infoNote:
        "New accounts are created with active transfer visibility once saved and can be hidden or edited anytime.",
      confirmLabel:
        cleaned.length === 1
          ? "Create account"
          : `Create ${cleaned.length} accounts`,
      onConfirm: () => executeCreateAccounts(cleaned),
    });
  };

  const executeSaveEdit = async () => {
    if (!editing) return;
    const cleaned = normalise(editing);
    const p = problemWith(cleaned);
    if (p) return toast.error(p);

    setBusyId(editing._id);
    const r = await dispatch(
      updateBankAccount({ id: editing._id, changes: cleaned }),
    );
    setBusyId(null);
    if (updateBankAccount.fulfilled.match(r)) {
      toast.success("Bank account updated");
      setEditing(null);
    } else {
      toast.error(String(r.payload));
    }
  };

  const saveEdit = () => {
    if (!editing) return;
    const cleaned = normalise(editing);
    const p = problemWith(cleaned);
    if (p) return toast.error(p);

    openConfirmModal({
      title: "Save account changes?",
      message: `${cleaned.bankName} · ${cleaned.accountNumber} (${cleaned.accountName})`,
      infoNote:
        "Updating account details changes what parents see immediately when making a bank transfer.",
      confirmLabel: "Save changes",
      onConfirm: executeSaveEdit,
    });
  };

  const executeToggleActive = async (a: BankAccount) => {
    setBusyId(a._id);
    const r = await dispatch(
      updateBankAccount({ id: a._id, changes: { isActive: !a.isActive } }),
    );
    setBusyId(null);
    if (updateBankAccount.fulfilled.match(r)) {
      toast.success(a.isActive ? "Hidden from parents" : "Visible to parents");
    } else {
      toast.error(String(r.payload));
    }
  };

  const toggleActive = (a: BankAccount) => {
    const nextActive = !a.isActive;
    openConfirmModal({
      title: nextActive
        ? "Show bank account to parents?"
        : "Hide bank account from parents?",
      message: `${a.bankName} · ${a.accountNumber} (${a.accountName})`,
      infoNote: nextActive
        ? "Parents will immediately see this account as an active transfer destination."
        : "Parents will no longer see this account for new transfers, while existing receipts remain intact.",
      confirmLabel: nextActive ? "Show account" : "Hide account",
      onConfirm: () => executeToggleActive(a),
    });
  };

  const remove = async (a: BankAccount) => {
    const ok = await confirm({
      title: "Delete bank account?",
      message: `${a.bankName} · ${a.accountNumber} will no longer be shown to parents. Past payments keep a record of it.`,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    setBusyId(a._id);
    const r = await dispatch(deleteBankAccount(a._id));
    setBusyId(null);
    if (deleteBankAccount.fulfilled.match(r))
      toast.success("Bank account deleted");
    else toast.error(String(r.payload));
  };

  if (!allowed) return null;

  return (
    <div className="page space-y-4 sm:space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Bank accounts"
        highlight="Bank"
        subtitle="Parents see active accounts on their bank-transfer page."
      />

      <div className="rounded-2xl border border-[var(--color-card-border)] bg-[var(--row-bg)]/70 px-4 py-3 text-xs sm:text-sm text-[var(--color-muted)] flex items-start gap-2.5">
        <Info
          size={16}
          className="text-[var(--color-primary)] shrink-0 mt-0.5"
        />
        <div className="space-y-0.5">
          <p className="font-medium text-[var(--color-primary)]">
            How bank transfer accounts work
          </p>
          <p>
            Spaces and hyphens in account numbers are automatically removed
            (6–34 alphanumeric characters). Hiding an account stops new
            transfers to it without affecting previously submitted payment
            records.
          </p>
        </div>
      </div>

      <PaymentMethodsPanel />

      <Panel title="Add accounts" subtitle="Add one, or several at once.">
        <form onSubmit={addAccounts} className="space-y-3">
          {rows.map((row, i) => (
            <div
              key={i}
              className="grid gap-3 md:grid-cols-[1fr_1fr_1.3fr_auto] items-end"
            >
              <label>
                <span className="form-label">Bank name</span>
                <input
                  className="form-input"
                  required
                  maxLength={120}
                  placeholder="e.g. GTBank"
                  value={row.bankName}
                  onChange={(e) => setRow(i, { bankName: e.target.value })}
                />
              </label>
              <label>
                <span className="form-label">Account number</span>
                <input
                  className="form-input font-mono"
                  required
                  inputMode="numeric"
                  maxLength={40}
                  placeholder="0123456789"
                  value={row.accountNumber}
                  onChange={(e) => setRow(i, { accountNumber: e.target.value })}
                />
              </label>
              <label>
                <span className="form-label">Account name</span>
                <input
                  className="form-input"
                  required
                  maxLength={160}
                  placeholder="e.g. Yare Height Learning Hub Ltd"
                  value={row.accountName}
                  onChange={(e) => setRow(i, { accountName: e.target.value })}
                />
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))}
                disabled={rows.length === 1}
                aria-label={`Remove row ${i + 1}`}
              >
                <X size={16} />
              </button>
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-2 pt-1">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRows((r) => [...r, { ...EMPTY }])}
              disabled={rows.length >= 20}
            >
              <Plus size={14} /> Another account
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <Check size={16} />
              )}
              Save {rows.length > 1 ? `${rows.length} accounts` : "account"}
            </button>
          </div>
        </form>
      </Panel>

      <Panel
        title="Your accounts"
        subtitle="Use the power button to toggle visibility or the trash icon to remove an account."
      >
        {status === "loading" && !items.length ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Landmark}
            title="No bank accounts yet"
            text="Parents can't pay by transfer until you add one."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <th>Bank</th>
                  <th>Account number</th>
                  <th>Account name</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => {
                  const isEditing = editing?._id === a._id;
                  const busy = busyId === a._id;
                  return (
                    <tr key={a._id}>
                      {isEditing ? (
                        <>
                          <td>
                            <input
                              className="form-input"
                              aria-label="Bank name"
                              value={editing?.bankName ?? ""}
                              onChange={(e) =>
                                patchEditing({ bankName: e.target.value })
                              }
                            />
                          </td>
                          <td>
                            <input
                              className="form-input font-mono"
                              aria-label="Account number"
                              value={editing?.accountNumber ?? ""}
                              onChange={(e) =>
                                patchEditing({ accountNumber: e.target.value })
                              }
                            />
                          </td>
                          <td>
                            <input
                              className="form-input"
                              aria-label="Account name"
                              value={editing?.accountName ?? ""}
                              onChange={(e) =>
                                patchEditing({ accountName: e.target.value })
                              }
                            />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="font-medium">{a.bankName}</td>
                          <td className="font-mono">{a.accountNumber}</td>
                          <td>{a.accountName}</td>
                        </>
                      )}
                      <td>
                        <StatusPill
                          status={a.isActive ? "active" : "inactive"}
                          label={a.isActive ? "Active" : "Hidden"}
                        />
                      </td>
                      <td>
                        <div className="flex justify-end gap-1">
                          {isEditing ? (
                            <>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={saveEdit}
                                disabled={busy}
                              >
                                {busy ? (
                                  <Loader2 className="animate-spin" size={14} />
                                ) : (
                                  <Check size={14} />
                                )}{" "}
                                Save
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => setEditing(null)}
                                disabled={busy}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                className="btn btn-ghost btn-sm !px-2"
                                title="Edit"
                                aria-label={`Edit ${a.bankName}`}
                                onClick={() =>
                                  setEditing({
                                    _id: a._id,
                                    bankName: a.bankName,
                                    accountNumber: a.accountNumber,
                                    accountName: a.accountName,
                                  })
                                }
                                disabled={busy}
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                className="btn btn-ghost btn-sm !px-2"
                                title={
                                  a.isActive
                                    ? "Hide from parents"
                                    : "Show to parents"
                                }
                                aria-label={
                                  a.isActive
                                    ? `Hide ${a.bankName}`
                                    : `Show ${a.bankName}`
                                }
                                onClick={() => toggleActive(a)}
                                disabled={busy}
                              >
                                <Power size={14} />
                              </button>
                              <button
                                className="btn btn-ghost btn-sm !px-2 text-red-600"
                                title="Delete"
                                aria-label={`Delete ${a.bankName}`}
                                onClick={() => remove(a)}
                                disabled={busy}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {modal.open && (
          <div
            onClick={closeModal}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.15 }}
              className="relative w-full max-w-md rounded-2xl border border-[var(--color-card-border)] bg-[var(--color-card)] text-[var(--color-primary)] p-5 sm:p-6 shadow-[var(--shadow-elevated)] space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${
                      modal.danger
                        ? "bg-[var(--color-danger-bg)] text-[var(--color-danger)]"
                        : "bg-[var(--row-bg)] text-[var(--color-primary)]"
                    }`}
                  >
                    {modal.danger ? (
                      <AlertTriangle size={18} />
                    ) : (
                      <Info size={18} />
                    )}
                  </span>
                  <h3 className="text-base sm:text-lg font-semibold leading-snug">
                    {modal.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={modalSubmitting}
                  aria-label="Close modal"
                  className="p-1.5 rounded-lg text-[var(--color-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--row-bg)] transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-[var(--color-primary)] leading-relaxed break-words">
                {modal.message}
              </p>

              {modal.infoNote && (
                <div className="rounded-xl border border-[var(--color-card-border)] bg-[var(--row-bg)] px-3.5 py-2.5 text-xs text-[var(--color-muted)] flex items-start gap-2">
                  <Info
                    size={14}
                    className="shrink-0 mt-0.5 text-[var(--color-primary)]"
                  />
                  <span>{modal.infoNote}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={modalSubmitting}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={runModalConfirm}
                  disabled={modalSubmitting}
                  className={`btn ${modal.danger ? "btn-danger" : "btn-primary"}`}
                >
                  {modalSubmitting && (
                    <Loader2 className="animate-spin" size={15} />
                  )}
                  <span>{modal.confirmLabel}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
