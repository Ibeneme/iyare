import { useEffect } from "react";
import toast from "react-hot-toast";
import { Check, CreditCard, Landmark, Layers, Loader2, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../store";
import { fetchPaymentMethods, updatePaymentMode } from "../../../store/features/platform/platformSettings.slice";
import type { PaymentMode } from "../../../store/models";
import useAuth from "../../../hooks/useAuth";
import { Panel } from "../../../components/ui";

const OPTIONS: { mode: PaymentMode; title: string; text: string; icon: LucideIcon }[] = [
  { mode: "paystack", title: "Paystack only", text: "Parents pay online by card or bank via Paystack.", icon: CreditCard },
  { mode: "bank_transfer", title: "Direct bank transfer only", text: "Parents transfer to your account and upload a receipt for you to approve.", icon: Landmark },
  { mode: "both", title: "Both", text: "Parents choose Paystack or a direct bank transfer.", icon: Layers },
];

/** Admin only: choose which payment methods parents see on /app/transactions. */
export default function PaymentMethodsPanel() {
  const dispatch = useAppDispatch();
  const { can } = useAuth();
  const allowed = can("manage_payment_methods");
  const { paymentMethods, savingPaymentMode, paymentMethodsError } = useAppSelector((s) => s.platform);
  const current = paymentMethods?.mode;

  useEffect(() => {
    if (allowed) dispatch(fetchPaymentMethods());
  }, [dispatch, allowed]);

  const choose = async (mode: PaymentMode) => {
    if (mode === current || savingPaymentMode) return;
    const r = await dispatch(updatePaymentMode(mode));
    if (updatePaymentMode.fulfilled.match(r)) {
      toast.success(`Parents can now pay with ${OPTIONS.find((o) => o.mode === mode)?.title.toLowerCase()}.`);
    } else toast.error(String(r.payload));
  };

  if (!allowed) return null;

  return (
    <Panel
      title="Payment methods"
      subtitle="Choose how parents can pay. Changes apply immediately. Bank transfers already submitted can still be reviewed."
      actions={savingPaymentMode ? <Loader2 className="animate-spin" size={18} aria-label="Saving" /> : null}
    >
      {!paymentMethods && !paymentMethodsError ? (
        <div className="flex justify-center py-6">
          <Loader2 className="animate-spin" />
        </div>
      ) : paymentMethodsError && !paymentMethods ? (
        <p className="text-sm text-red-600">{paymentMethodsError}</p>
      ) : (
        <div role="radiogroup" aria-label="Payment methods for parents" className="grid gap-3 sm:grid-cols-3">
          {OPTIONS.map(({ mode, title, text, icon: Icon }) => {
            const on = current === mode;
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={savingPaymentMode}
                onClick={() => choose(mode)}
                className={`text-left rounded-2xl border p-4 space-y-2 transition-all disabled:opacity-70 ${
                  on
                    ? "bg-[var(--lp-green-deep)] dark:bg-emerald-950/90 text-white border-[var(--lp-green-deep)] dark:border-emerald-400/60 shadow-sm"
                    : "bg-[var(--color-card)] text-[var(--color-primary)] border-[var(--color-card-border)] hover:border-emerald-600/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-semibold text-sm">
                    <Icon size={16} aria-hidden="true" /> {title}
                  </span>
                  {on && <Check size={16} aria-hidden="true" />}
                </div>
                <p className={`text-xs ${on ? "text-white/85" : "text-[var(--color-muted)]"}`}>{text}</p>
              </button>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
