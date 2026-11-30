import { apiThunk } from "../../api";
import { setCookie } from "../../../utils/cookies";

/** POST /api/accounts/change-password: any signed-in role. No state to keep; callers read the thunk result. */
export const changePassword = apiThunk<string, { currentPassword: string; newPassword: string }>("account/changePassword", async (b, api) => {
  const data = (await api.post("/api/accounts/change-password", b)).data;
  // Other devices are signed out; this one gets a fresh token (and refresh cookie) in the same response.
  if (data.token) setCookie("token", data.token, 1);
  return data.message;
});
