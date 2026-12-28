import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/AdminSart/api";

const superadminApi = axios.create({ baseURL: `${API_BASE.replace(/\/$/, "")}/superadmin/` });

// Super Admin uses its own token, separate from the normal admin token,
// so a regular admin session and a super-admin session can coexist.
superadminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("superadmin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

superadminApi.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    if (status === 401 || status === 403) {
      localStorage.removeItem("superadmin_token");
      localStorage.removeItem("superadmin");
      const prefix = window.location.pathname.startsWith("/AdminSart") ? "/AdminSart" : "";
      window.location.href = `${prefix}/superadmin/login`;
    }
    return Promise.reject(err);
  },
);

// ── AUTH ─────────────────────────────────────────────────────────
// STEP 1 — { username, password } → verifies password, sends a 4-digit OTP
// to the registered mobile number, returns { loginOtpToken, phone }
export const superAdminLogin = (data) => superadminApi.post("auth/login", data);
// STEP 2 — { loginOtpToken, otp } → verifies OTP, returns accessToken/refreshToken
export const superAdminVerifyLoginOtp = (data) => superadminApi.post("auth/login/verify-otp", data);
// STEP 1 — { name, username, email, phone, password } → sends OTP to phone, no account yet
export const superAdminRegister = (data) => superadminApi.post("auth/register", data);
// STEP 2 — { phone, otp } → verifies OTP and creates the account
export const superAdminVerifyRegisterOtp = (data) => superadminApi.post("auth/register/verify-otp", data);
// STEP 1 — { identifier } (email or 10-digit mobile) → sends OTP to registered phone
export const superAdminForgotPassword = (data) => superadminApi.post("auth/forgot-password", data);
// STEP 2 — { identifier, otp, newPassword, confirmPassword } → verifies OTP,
// resets password, and returns fresh tokens (auto-login)
export const superAdminResetPassword = (data) => superadminApi.post("auth/reset-password", data);
export const superAdminLogout = () => superadminApi.post("auth/logout");
export const superAdminMe = () => superadminApi.get("auth/me");

// ── SPECIAL COUPONS (Super Admin only) ────────────────────────────
export const getSpecialCoupons = (params) => superadminApi.get("coupons", { params });
export const getSpecialCouponById = (id) => superadminApi.get(`coupons/${id}`);
export const createSpecialCoupon = (data) => superadminApi.post("coupons", data);
export const updateSpecialCoupon = (id, data) => superadminApi.put(`coupons/${id}`, data);
export const deleteSpecialCoupon = (id) => superadminApi.delete(`coupons/${id}`);

// ── DASHBOARD (Super Admin only) ──────────────────────────────────
export const getAllUsersSuperAdmin = () => superadminApi.get("dashboard/users");
export const getAllOrdersSuperAdmin = (params) => superadminApi.get("dashboard/orders", { params });
export const updateOrderStatusSuperAdmin = (id, status) =>
  superadminApi.put(`dashboard/orders/${id}/status`, { status });
export const getCouponUsageReport = () => superadminApi.get("dashboard/coupons/usage");
export const getAdminsSuperAdmin = () => superadminApi.get("admins");
export const createAdminSuperAdmin = (data) => superadminApi.post("admins", data);
export const deleteAdminSuperAdmin = (id) => superadminApi.delete(`admins/${id}`);

export default superadminApi;
