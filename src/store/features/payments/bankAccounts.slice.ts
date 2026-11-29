import { createSlice } from "@reduxjs/toolkit";
import { apiThunk, idle, trackStatus, type AsyncSlice } from "../../api";
import type { BankAccount, BankAccountInput, Id } from "../../models";

/** Parent (and admin): GET /api/bank/bank-accounts/active. Where to send a transfer. */
export const fetchActiveBankAccounts = apiThunk<BankAccount[]>(
  "bankAccounts/active",
  async (_, api) => {
    console.log("[bankAccounts/active] fetching active bank accounts...");
    try {
      const res = await api.get("/api/bank/bank-accounts/active");
      console.log("[bankAccounts/active] response:", res.data);
      return res.data.data;
    } catch (err) {
      console.error("[bankAccounts/active] error:", err);
      throw err;
    }
  },
);

/** Admin: GET /api/bank/bank-accounts. Every account, including switched-off ones. */
export const fetchBankAccounts = apiThunk<BankAccount[]>(
  "bankAccounts/fetch",
  async (_, api) => {
    console.log("[bankAccounts/fetch] fetching all bank accounts...");
    try {
      const res = await api.get("/api/bank/bank-accounts");
      console.log("[bankAccounts/fetch] response:", res.data);
      return res.data.data;
    } catch (err) {
      console.error("[bankAccounts/fetch] error:", err);
      throw err;
    }
  },
);

/** Admin: POST /api/bank/bank-accounts with { accounts: [...] }. Adds one or several at once. */
export const createBankAccounts = apiThunk<BankAccount[], BankAccountInput[]>(
  "bankAccounts/create",
  async (accounts, api) => {
    console.log("[bankAccounts/create] creating accounts:", accounts);
    try {
      const res = await api.post("/api/bank/bank-accounts", { accounts });
      console.log("[bankAccounts/create] response:", res.data);
      return res.data.data;
    } catch (err) {
      console.error("[bankAccounts/create] error:", err);
      throw err;
    }
  },
);

/** Admin: PUT /api/bank/bank-accounts/:id (edit fields or toggle isActive). */
export const updateBankAccount = apiThunk<
  BankAccount,
  { id: Id; changes: Partial<BankAccountInput> }
>("bankAccounts/update", async ({ id, changes }, api) => {
  console.log("[bankAccounts/update] updating account:", { id, changes });
  try {
    const res = await api.put(`/api/bank/bank-accounts/${id}`, changes);
    console.log("[bankAccounts/update] response:", res.data);
    return res.data.data;
  } catch (err) {
    console.error("[bankAccounts/update] error:", err);
    throw err;
  }
});

/** Admin: DELETE /api/bank/bank-accounts/:id */
export const deleteBankAccount = apiThunk<Id, Id>(
  "bankAccounts/delete",
  async (id, api) => {
    console.log("[bankAccounts/delete] deleting account id:", id);
    try {
      const res = await api.delete(`/api/bank/bank-accounts/${id}`);
      console.log("[bankAccounts/delete] response:", res.data);
      return id;
    } catch (err) {
      console.error("[bankAccounts/delete] error:", err);
      throw err;
    }
  },
);

interface State extends AsyncSlice {
  /** Admin list (all accounts). */
  items: BankAccount[];
  /** What parents see (active only). */
  active: BankAccount[];
}

const initialState: State = { ...idle, items: [], active: [] };

const slice = createSlice({
  name: "bankAccounts",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchActiveBankAccounts.fulfilled, (s, a) => {
      console.log("[reducer] fetchActiveBankAccounts.fulfilled:", a.payload);
      s.active = a.payload;
    });
    b.addCase(fetchBankAccounts.fulfilled, (s, a) => {
      console.log("[reducer] fetchBankAccounts.fulfilled:", a.payload);
      s.items = a.payload;
    });
    b.addCase(createBankAccounts.fulfilled, (s, a) => {
      console.log("[reducer] createBankAccounts.fulfilled:", a.payload);
      s.items.push(...a.payload);
    });
    b.addCase(updateBankAccount.fulfilled, (s, a) => {
      console.log("[reducer] updateBankAccount.fulfilled:", a.payload);
      s.items = s.items.map((x) => (x._id === a.payload._id ? a.payload : x));
      s.active = s.active.map((x) => (x._id === a.payload._id ? a.payload : x));
    });
    b.addCase(deleteBankAccount.fulfilled, (s, a) => {
      console.log("[reducer] deleteBankAccount.fulfilled:", a.payload);
      s.items = s.items.filter((x) => x._id !== a.payload);
      s.active = s.active.filter((x) => x._id !== a.payload);
    });
    trackStatus(b, [
      fetchActiveBankAccounts,
      fetchBankAccounts,
      createBankAccounts,
      updateBankAccount,
      deleteBankAccount,
    ]);
  },
});

export default slice.reducer;