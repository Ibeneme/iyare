import { createSlice } from "@reduxjs/toolkit";
import { apiThunk, idle, trackStatus, type AsyncSlice } from "../../api";
import type { PaymentMethods, PaymentMode, PlatformSettings } from "../../models";

interface Payload { data: PlatformSettings; trialPresets: number[] }

export const fetchPlatformSettings = apiThunk<Payload>("platform/fetch", async (_, api) => {
  const r = (await api.get("/api/platform-settings")).data;
  return { data: r.data, trialPresets: r.trialPresets };
});
/** PUT /api/platform-settings/trial: only affects students who sign up afterwards. */
export const updateTrial = apiThunk<Payload, { enabled?: boolean; days?: number }>("platform/trial", async (b, api) => {
  const r = (await api.put("/api/platform-settings/trial", b)).data;
  return { data: r.data, trialPresets: r.trialPresets };
});

/** Parent & admin: GET /api/platform-settings/payment-methods (which payment buttons to show). */
export const fetchPaymentMethods = apiThunk<PaymentMethods>("platform/paymentMethods", async (_, api) =>
  (await api.get("/api/platform-settings/payment-methods")).data.data
);
/** Admin: PUT /api/platform-settings/payment-methods { mode } */
export const updatePaymentMode = apiThunk<PaymentMethods, PaymentMode>("platform/paymentMode", async (mode, api) =>
  (await api.put("/api/platform-settings/payment-methods", { mode })).data.data
);

interface State extends AsyncSlice {
  settings: PlatformSettings | null;
  trialPresets: number[];
  /** null until loaded: callers should not guess which methods are on. */
  paymentMethods: PaymentMethods | null;
  paymentMethodsError: string | null;
  savingPaymentMode: boolean;
}
const slice = createSlice({
  name: "platform",
  initialState: {
    ...idle,
    settings: null,
    trialPresets: [7, 14, 28, 42],
    paymentMethods: null,
    paymentMethodsError: null,
    savingPaymentMode: false,
  } as State,
  reducers: {},
  extraReducers: (b) => {
    const take = (s: State, p: Payload) => {
      s.settings = p.data;
      s.trialPresets = p.trialPresets;
    };
    b.addCase(fetchPlatformSettings.fulfilled, (s, a) => take(s, a.payload));
    b.addCase(updateTrial.fulfilled, (s, a) => take(s, a.payload));
    // Payment methods keep their own flags so the parent page and the trial panel don't fight over `status`.
    b.addCase(fetchPaymentMethods.pending, (s) => void (s.paymentMethodsError = null));
    b.addCase(fetchPaymentMethods.fulfilled, (s, a) => void (s.paymentMethods = a.payload));
    b.addCase(fetchPaymentMethods.rejected, (s, a) => void (s.paymentMethodsError = a.payload ?? "Could not load payment options"));
    b.addCase(updatePaymentMode.pending, (s) => void (s.savingPaymentMode = true));
    b.addCase(updatePaymentMode.rejected, (s) => void (s.savingPaymentMode = false));
    b.addCase(updatePaymentMode.fulfilled, (s, a) => {
      s.savingPaymentMode = false;
      s.paymentMethods = a.payload;
      if (s.settings) s.settings.payments = { ...(s.settings.payments ?? {}), mode: a.payload.mode };
    });
    trackStatus(b, [fetchPlatformSettings, updateTrial]);
  },
});
export default slice.reducer;
