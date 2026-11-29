import { createSlice } from "@reduxjs/toolkit";
import { apiThunk, idle, trackStatus, type AsyncSlice } from "../../api";
import type { Currency, Id, ManualPayment, ManualPaymentStatus } from "../../models";

export interface SubmitManualPaymentInput {
  studentIds: Id[];
  receipts: File[];
  bankAccountId?: Id;
  amount?: number;
  currency?: Currency;
  note?: string;
}

export type ManualPaymentFilter = ManualPaymentStatus | "all";
export interface ManualPaymentQuery { status?: ManualPaymentFilter; page?: number; limit?: number }
interface QueuePage {
  data: ManualPayment[];
  total: number;
  page: number;
  counts: Partial<Record<ManualPaymentStatus, number>>;
}

/** Parent: POST /api/manual-payments (multipart). Receipts go in the "receipts" field. */
export const submitManualPayment = apiThunk<ManualPayment, SubmitManualPaymentInput>(
  "manualPayments/submit",
  async ({ studentIds, receipts, bankAccountId, amount, currency, note }, api) => {
    const form = new FormData();
    studentIds.forEach((id) => form.append("studentIds", id));
    receipts.forEach((file) => form.append("receipts", file, file.name));
    if (bankAccountId) form.append("bankAccountId", bankAccountId);
    if (amount != null && Number.isFinite(amount)) form.append("amount", String(amount));
    if (currency) form.append("currency", currency);
    if (note) form.append("note", note);
    const res = await api.post("/api/manual-payments", form, {
      // Axios drops this and lets the browser add the multipart boundary.
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000, // receipts can be several MB on slow connections
    });
    return res.data.data;
  }
);

/** Parent: GET /api/manual-payments/mine */
export const fetchMyManualPayments = apiThunk<ManualPayment[]>("manualPayments/mine", async (_, api) =>
  (await api.get("/api/manual-payments/mine")).data.data
);

/** Admin: GET /api/manual-payments?status=pending */
export const fetchManualPaymentQueue = apiThunk<QueuePage, ManualPaymentQuery | void>("manualPayments/queue", async (q, api) =>
  (await api.get("/api/manual-payments", { params: { status: "pending", ...(q || {}) } })).data
);

/** Admin: PATCH /api/manual-payments/:id/approve. The server enrolls every student on it. */
export const approveManualPayment = apiThunk<ManualPayment, { id: Id; durationDays?: number; note?: string }>(
  "manualPayments/approve",
  async ({ id, ...body }, api) => (await api.patch(`/api/manual-payments/${id}/approve`, body)).data.data
);

/** Admin: PATCH /api/manual-payments/:id/reject */
export const rejectManualPayment = apiThunk<ManualPayment, { id: Id; reason: string }>(
  "manualPayments/reject",
  async ({ id, reason }, api) => (await api.patch(`/api/manual-payments/${id}/reject`, { reason })).data.data
);

interface State extends AsyncSlice {
  /** Parent's own submissions. */
  mine: ManualPayment[];
  /** Admin review list for the current filter. */
  queue: ManualPayment[];
  queueFilter: ManualPaymentFilter;
  total: number;
  page: number;
  counts: QueuePage["counts"];
  /** Separate flags so a submit or review does not blank the lists. */
  submitting: boolean;
  submitError: string | null;
  reviewingId: Id | null;
}

const initialState: State = {
  ...idle,
  mine: [],
  queue: [],
  queueFilter: "pending",
  total: 0,
  page: 1,
  counts: {},
  submitting: false,
  submitError: null,
  reviewingId: null,
};

const slice = createSlice({
  name: "manualPayments",
  initialState,
  reducers: {
    clearSubmitError: (s) => void (s.submitError = null),
  },
  extraReducers: (b) => {
    // Parent submit
    b.addCase(submitManualPayment.pending, (s) => {
      s.submitting = true;
      s.submitError = null;
    });
    b.addCase(submitManualPayment.fulfilled, (s, a) => {
      s.submitting = false;
      s.mine.unshift(a.payload);
    });
    b.addCase(submitManualPayment.rejected, (s, a) => {
      s.submitting = false;
      s.submitError = a.payload ?? "Could not submit your receipt";
    });
    b.addCase(fetchMyManualPayments.fulfilled, (s, a) => void (s.mine = a.payload));

    // Admin queue
    b.addCase(fetchManualPaymentQueue.pending, (s, a) => void (s.queueFilter = a.meta.arg?.status ?? "pending"));
    b.addCase(fetchManualPaymentQueue.fulfilled, (s, a) => {
      s.queue = a.payload.data;
      s.total = a.payload.total;
      s.page = a.payload.page;
      s.counts = a.payload.counts ?? {};
    });

    // Admin review (approve / reject share the same bookkeeping)
    for (const thunk of [approveManualPayment, rejectManualPayment]) {
      b.addCase(thunk.pending, (s, a) => void (s.reviewingId = a.meta.arg.id));
      b.addCase(thunk.rejected, (s) => void (s.reviewingId = null));
      b.addCase(thunk.fulfilled, (s, a) => {
        s.reviewingId = null;
        const p = a.payload;
        const before = s.queue.length;
        // Leave the item in place only if it still matches the current filter.
        s.queue =
          s.queueFilter === "all" || s.queueFilter === p.status
            ? s.queue.map((x) => (x._id === p._id ? p : x))
            : s.queue.filter((x) => x._id !== p._id);
        if (s.queue.length < before) s.total = Math.max(0, s.total - 1);
        s.counts.pending = Math.max(0, (s.counts.pending ?? 1) - 1);
        s.counts[p.status] = (s.counts[p.status] ?? 0) + 1;
      });
    }

    trackStatus(b, [fetchMyManualPayments, fetchManualPaymentQueue]);
  },
});

export const { clearSubmitError } = slice.actions;
export default slice.reducer;
