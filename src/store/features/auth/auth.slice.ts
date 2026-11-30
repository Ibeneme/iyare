
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
// --- Change 1: Import the configured axiosInstance ---
import axiosInstance from '../../../lib/axiosInstance';
import { setCookie } from '../../../utils/cookies';

//import UserType from '../../../pages/app/users/UserManagement'


// type UserType =
//     | "admin"
//     | "teacher"
//     | "student"
//     | "parent"
//     | "notFound"
//     | "course"
//     | "department"
//     | "grade";


interface AdminState {
    admin: {
        _id: string;
        email: string;
        role: string;
        token: string;
    } | null;
    loading: boolean;
    error: string | null;
    successMessage: string | null;
    resetToken: string | null;
}

const initialState: AdminState = {
    admin: null,
    loading: false,
    error: null,
    successMessage: null,
    resetToken: null,
};

// Base API Path
const API_BASE = `/api/admin`;
const API_BASE_USERS = `/api/users`;
// --- Thunks (Refactored to use axiosInstance) ---

// Register Admin
export const registerAdmin = createAsyncThunk(
    'admin/register',
    async ({ email, password, role }: { email: string; password: string; role: string }, thunkAPI) => {
        try {
            // Use axiosInstance
            const response = await axiosInstance.post(`${API_BASE}/register`, { email, password, role });
            return response.data;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Registration failed');
        }
    }
);

// Login Admin
export const loginAdmin = createAsyncThunk(
    'admin/login',
    async ({ email, password }: { email: string; password: string }, thunkAPI) => {
        try {
            // Use axiosInstance
            const response = await axiosInstance.post(`${API_BASE}/login`, { email, password });
            return response.data;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Login failed');
        }
    }
);

// Forgot Password
export const forgotPassword = createAsyncThunk(
    'admin/forgotPassword',
    async ({ email }: { email: string }, thunkAPI) => {
        try {
            // Use axiosInstance
            const response = await axiosInstance.post(`${API_BASE}/forgot-password`, { email });
            return response.data.message;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to send OTP');
        }
    }
);

// Resend OTP
export const resendOtp = createAsyncThunk(
    'admin/resendOtp',
    async ({ email }: { email: string }, thunkAPI) => {
        try {
            // Use axiosInstance
            const response = await axiosInstance.post(`${API_BASE}/resend-otp`, { email });
            return response.data.message;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Failed to resend OTP');
        }
    }
);

// Verify OTP
export const verifyOtp = createAsyncThunk(
    'admin/verifyOtp',
    async ({ email, otp }: { email: string; otp: string }, thunkAPI) => {
        try {
            // Use axiosInstance
            const response = await axiosInstance.post(`${API_BASE}/verify-forgot-password`, { email, otp });
            return response.data.resetToken;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Invalid OTP');
        }
    }
);

// Reset Password (Kept manual header due to unique temporary token)
export const resetPassword = createAsyncThunk(
    'admin/resetPassword',
    async (
        { email, password, resetToken }: { email: string; password: string; resetToken: string },
        thunkAPI
    ) => {
        try {
            // Use axiosInstance with manual header for the temporary reset token
            const response = await axiosInstance.post(
                `${API_BASE}/reset-password`,
                { email, password },
                {
                    headers: {
                        Authorization: `Bearer ${resetToken}`,
                    },
                }
            );
            return response.data.message;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Password reset failed');
        }
    }
);


export const fetchAllAdmins = createAsyncThunk("admin/fetchAll", async (_, thunkAPI) => {
    try {
        // Use axiosInstance
        const res = await axiosInstance.get(API_BASE);
        return res.data.data;
    } catch (err: any) {
        return thunkAPI.rejectWithValue(err.response?.data?.message || "Failed to fetch admins");
    }
});

export const fetchAdminById = createAsyncThunk(
    "user/fetchAdminById",
    async ({ id, userType }: { id: string; userType: string }, thunkAPI) => {
        try {
            // Use axiosInstance
            const res = await axiosInstance.get(`${API_BASE}/${userType}/${id}`);
            return res.data.data;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(
                err.response?.data?.message || "Failed to fetch user"
            );
        }
    }
);

export type UserType = "admin" | "superAdmin" | "moderator";

export const toggleSuspendAdmin = createAsyncThunk(
    "admin/suspend",
    async (
        { id, userType }: { id: string; userType: UserType },
        thunkAPI
    ) => {
        try {
            const res = await axiosInstance.put(`${API_BASE}/suspend/${id}`, { userType });
            return { id, userType, message: res.data.message };
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || "Failed to toggle suspension");
        }
    }
);

export const deleteAdmin = createAsyncThunk(
    "admin/delete",
    async (
        { id, userType }: { id: string; userType: UserType }, // <-- FIXED from any[]
        thunkAPI
    ) => {
        try {
            const res = await axiosInstance.delete(`${API_BASE}/delete/${id}`, {
                data: { userType },
            });
            return { id, userType, message: res.data.message };
        } catch (err: any) {
            return thunkAPI.rejectWithValue(
                err.response?.data?.message || "Failed to delete admin"
            );
        }
    }
);
export const updateSelfAdmin = createAsyncThunk(
    "admin/updateSelf",
    async (
        { id, email, password, currentPassword }: { id: string; email?: string; password?: string; currentPassword?: string },
        thunkAPI
    ) => {
        try {
            // The access token is added by the axios interceptor. Changing email or password needs the current password.
            const res = await axiosInstance.put(`${API_BASE}/self-update/${id}`, { email, password, currentPassword });
            // A password change signs out other devices and returns a fresh token for this one.
            if (res.data.token) setCookie("token", res.data.token, 1);
            return res.data.data;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || "Failed to update profile");
        }
    }
);

export const addAdmin = createAsyncThunk(
    "admin/add",
    async (
        { email, password, role, firstName, lastName, username }: { email: string; password: string; role: string; firstName: string, lastName: string; username?: string },
        thunkAPI
    ) => {
        try {
            // Token check is no longer needed here as it's handled by the interceptor
            // Removed: const token: string | null = getCookie("yareadmintoken") || getCookie("token");
            // Removed: if (!token) { return thunkAPI.rejectWithValue("Authorization token not found."); }

            // Use axiosInstance
            const res = await axiosInstance.post(
                `${API_BASE}/add-admin`,
                { email, password, role, firstName, lastName, ...(username && { username }) }
            );
            return res.data;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || "Failed to add admin");
        }
    }
);


// Verify Authentication Token (Added Route Integration)
export const verifyAuthToken = createAsyncThunk(
    'admin/verifyAuthToken',
    async (_, thunkAPI) => {
        try {
            // Uses axiosInstance; authorization header will be automatically injected by interceptors if token is stored
            const response = await axiosInstance.get(`${API_BASE_USERS}/verify-token`);
            return response.data.data;
        } catch (err: any) {
            return thunkAPI.rejectWithValue(err.response?.data?.message || 'Token verification failed');
        }
    }
);


const adminAuthSlice = createSlice({
    name: 'adminAuth',
    initialState,
    reducers: {
        logoutAdmin(state) {
            state.admin = null;
            state.resetToken = null;
            state.successMessage = null;
            state.error = null;
        },
        clearAuthState(state) {
            state.loading = false;
            state.error = null;
            state.successMessage = null;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(registerAdmin.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(registerAdmin.fulfilled, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.admin = action.payload;
            })
            .addCase(registerAdmin.rejected, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(loginAdmin.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(loginAdmin.fulfilled, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.admin = action.payload;
            })
            .addCase(loginAdmin.rejected, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.error = action.payload;
            })

            .addCase(forgotPassword.fulfilled, (state, action: PayloadAction<string>) => {
                state.successMessage = action.payload;
                state.error = null;
            })
            .addCase(forgotPassword.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })

            .addCase(resendOtp.fulfilled, (state, action: PayloadAction<string>) => {
                state.successMessage = action.payload;
                state.error = null;
            })
            .addCase(resendOtp.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })

            .addCase(verifyOtp.fulfilled, (state, action: PayloadAction<string>) => {
                state.resetToken = action.payload;
                state.error = null;
            })
            .addCase(verifyOtp.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })

            .addCase(resetPassword.fulfilled, (state, action: PayloadAction<string>) => {
                state.successMessage = action.payload;
                state.resetToken = null;
                state.error = null;
            })
            .addCase(resetPassword.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })

            // Fetch All Admins
            .addCase(fetchAllAdmins.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchAllAdmins.fulfilled, (state) => {
                state.loading = false;
                // state.admins = action.payload;
            })
            .addCase(fetchAllAdmins.rejected, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Fetch Admin By ID
            .addCase(fetchAdminById.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchAdminById.fulfilled, (state) => {
                state.loading = false;
                // state.currentAdmin = action.payload;
            })
            .addCase(fetchAdminById.rejected, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.error = action.payload;
            })

            // Toggle Suspend
            .addCase(toggleSuspendAdmin.fulfilled, (state, action: PayloadAction<{ id: string; message: string }>) => {
                // state.admins = state.admins.map((admin) =>
                //     admin._id === action.payload.id
                //         ? { ...admin, isSuspended: !admin.isSuspended }
                //         : admin
                // );
                state.successMessage = action.payload.message;
            })
            .addCase(toggleSuspendAdmin.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })

            // Soft Delete
            .addCase(deleteAdmin.fulfilled, (state, action: PayloadAction<{ id: string; message: string }>) => {
                //state.admins = state.admins.filter((admin) => admin._id !== action.payload.id);
                state.successMessage = action.payload.message;
            })
            .addCase(deleteAdmin.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })


            .addCase(updateSelfAdmin.fulfilled, (state) => {
                // state.currentAdmin = action.payload;
                state.successMessage = "Admin profile updated successfully";
            })
            .addCase(updateSelfAdmin.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            })

            // Verify Auth Token Reducers
            .addCase(verifyAuthToken.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(verifyAuthToken.fulfilled, (state, action: PayloadAction<any>) => {
                state.loading = false;
                // Optionally update admin state or payload data returned by verification route
                if (action.payload?.user) {
                    state.admin = { ...state.admin, ...action.payload.user };
                }
            })
            .addCase(verifyAuthToken.rejected, (state, action: PayloadAction<any>) => {
                state.loading = false;
                state.error = action.payload;
                state.admin = null; // Clear session if token verification fails
            })

            .addCase(addAdmin.fulfilled, (state) => {
                //state.admins.push(action.payload);
                state.successMessage = "Admin created successfully";
            })
            .addCase(addAdmin.rejected, (state, action: PayloadAction<any>) => {
                state.error = action.payload;
            });
    },
});

export const { logoutAdmin, clearAuthState } = adminAuthSlice.actions;
export default adminAuthSlice.reducer;