import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/AdminSart/api/";

const api = axios.create({ baseURL: API_BASE });

// Attach JWT token to every request (prefers superadmin_token on /superadmin routes)
api.interceptors.request.use((config) => {
  const isSuperAdminRoute =
    typeof window !== "undefined" && (window.location.pathname || "").includes("/superadmin");
  const token = isSuperAdminRoute
    ? localStorage.getItem("superadmin_token") || localStorage.getItem("token")
    : localStorage.getItem("token") || localStorage.getItem("superadmin_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const pathname = window.location.pathname || "";
      const prefix = pathname.startsWith("/AdminSart") ? "/AdminSart" : "";
      if (pathname.includes("/superadmin")) {
        localStorage.removeItem("superadmin_token");
        localStorage.removeItem("superadmin");
        window.location.href = `${prefix}/superadmin/login`;
      } else {
        localStorage.removeItem("token");
        localStorage.removeItem("admin");
        window.location.href = `${prefix}/login`;
      }
    }
    return Promise.reject(err);
  },
);

// ── AUTH ─────────────────────────────────────────────────────────
export const loginAdmin = (data) => api.post("admin/login", data);
export const registerAdmin = (data) => api.post("admin/register", data);

// ── UPLOAD ───────────────────────────────────────────────────────
export const uploadImage = (formData) =>
  api.post("upload", formData);

// ── CATEGORIES ───────────────────────────────────────────────────
export const getCategories = () => api.get("category/all");
export const getCategoryById = (id) => api.get(`category/${id}`);
export const createCategory = (data) => api.post("category/create", data);
export const updateCategory = (data) => {
  const { _id, id, ...rest } = data;
  return api.put(`category/update/${_id || id}`, rest);
};
export const deleteCategory = (_id) => api.delete(`category/delete/${_id}`);

// ── SUB-CATEGORIES ───────────────────────────────────────────────
export const getSubCategories = () => api.get("subcategory/all");
export const getSubCategoriesByCategoryId = (categoryId) =>
  api.get(`subcategory/${categoryId}`);
export const createSubCategory = (data) => api.post("subcategory/create", data);
export const updateSubCategory = (data) => {
  const { _id, id, ...rest } = data;
  return api.put(`subcategory/update/${_id || id}`, rest);
};
export const deleteSubCategory = (_id) => api.delete(`subcategory/delete/${_id}`);

// ── SUB-SUB-CATEGORIES ───────────────────────────────────────────
export const getSubSubCategories = () => api.get("sub-subcategory/all");
export const getSubSubCategoryById = (subCategoryId) =>
  api.get(`sub-subcategory/${subCategoryId}`);
export const createSubSubCategory = (data) =>
  api.post("sub-subcategory/create", data);
export const updateSubSubCategory = (data) => {
  const { _id, id, ...rest } = data;
  return api.put(`sub-subcategory/update/${_id || id}`, rest);
};
export const deleteSubSubCategory = (_id) =>
  api.delete(`sub-subcategory/delete/${_id}`);

// ── PRODUCTS ─────────────────────────────────────────────────────
export const getProducts = () => api.get("product/all");
export const getProductById = (id) => api.get(`product/${id}`);
export const getProductsBySubSubCategoryId = (subsubcategoryId) =>
  api.get(`products/sub-subcategory/${subsubcategoryId}`);
export const createProduct = (data) => api.post("product/create", data);
export const updateProduct = (data) => {
  const { _id, id, ...rest } = data;
  return api.put(`product/update/${_id || id}`, rest);
};
export const deleteProduct = (_id) => api.delete(`product/delete/${_id}`);

// ── REVIEWS ──────────────────────────────────────────────────────
export const getReviews = () => api.get("review/all/data");
export const addReview = (data) => api.post("review/add", data);
export const updateReview = (data) => {
  const { _id, id, ...rest } = data;
  return api.put(`review/update/${_id || id}`, rest);
};
export const deleteReview = (_id) => api.delete(`review/delete/${_id}`);

// ── USERS ────────────────────────────────────────────────────────
export const getAllUsers = () => api.get("user/all");
export const approveUser = (userId) => api.put(`user/approve/${userId}`);
export const deleteUser = (userId) => api.delete(`user/${userId}`);

// ── BUSINESS USERS ───────────────────────────────────────────────
export const getAllBusinessUsers = () => api.get("business/all");
export const approveBusinessUser = (id) => api.put(`business/approve/${id}`);
export const rejectBusinessUser = (id) => api.put(`business/reject/${id}`);
export const deleteBusinessUser = (id) => api.delete(`business/${id}`);

// ── LOGO / BRAND ─────────────────────────────────────────────────
export const getLogo = () => api.get("logo");
export const createLogo = (data) => api.post("logo/create", data);
export const updateLogo = (data) => {
  const { _id, id, ...rest } = data;
  return api.put(`logo/update/${_id || id}`, rest);
};
export const deleteLogo = (id) => api.delete(`logo/delete/${id}`);

// ── PINCODE ──────────────────────────────────────────────────────
export const getPincodes = () => api.get("pincode/all");
export const createPincode = (data) => api.post("pincode/create", data);
export const updatePincode = (id, data) => api.put(`pincode/update/${id}`, data);
export const deletePincode = (id) => api.delete(`pincode/delete/${id}`);

// ── COUPON CODES ─────────────────────────────────────────────────
export const getCoupons = () => api.get("coupon/all");
export const createCoupon = (data) => api.post("coupon/create", data);
export const deleteCoupon = (id) => api.delete(`coupon/delete/${id}`);

// ── ORDERS ───────────────────────────────────────────────────────
export const getOrders = () => api.get("kitchen/orders");
export const updateOrderStatus = (id, status) =>
  api.put(`kitchen/order/status/${id}`, { status });
export const getManagedOrders = (params) => api.get("orders/manage", { params });
export const updateManagedOrderStatus = (id, status) =>
  api.patch(`orders/${encodeURIComponent(id)}/status`, { status });
export const deleteManagedOrder = (id) =>
  api.delete(`orders/${encodeURIComponent(id)}`);
export const getStats = () => api.get("order/stats");

// ── ADDRESS ──────────────────────────────────────────────────────
export const getAddresses = () => api.get("address/all/data");
export const deleteAddress = (_id) => api.delete(`address/delete/${_id}`);

// ── SWIPER ───────────────────────────────────────────────────────
export const getSwipers = () => api.get("swiper/all");
export const createSwiper = (data) => api.post("swiper/create", data);
export const deleteSwiper = (_id) => api.delete(`swiper/delete/${_id}`);

// ── SEO ──────────────────────────────────────────────────────────
export const getSeo = () => api.get("seo/all");
export const getSeoById = (id) => api.get(`seo/${id}`);
export const createSeo = (data) => api.post("seo/create", data);
export const updateSeo = (id, data) => api.put(`seo/update/${id}`, data);
export const deleteSeo = (id) => api.delete(`seo/delete/${id}`);

// ── OFFERS ───────────────────────────────────────────────────────
export const getOffers = () => api.get("offer");
export const createOffer = (data) => api.post("offer/create", data);
export const updateOffer = (id, data) => api.put(`offer/update/${id}`, data);
export const deleteOffer = (id) => api.delete(`offer/delete/${id}`);

// ── CARRIERS ─────────────────────────────────────────────────────
export const getCarriers = () => api.get("carriers");
export const getCarrierBookings = () => api.get("carriers/bookings");
export const toggleCarrierAvailability = (id, isAvailable) =>
  api.patch(`carriers/${id}/availability`, { isAvailable });
export const deleteCarrier = (id) => api.delete(`carriers/${id}`);

// ── RENTALS / PARKING / DRIVERS ──────────────────────────────────
export const getRentals = () => api.get("rentals");
export const deleteRental = (id) => api.delete(`rentals/${id}`);
export const getParkingSpaces = () => api.get("parking");
export const deleteParkingSpace = (id) => api.delete(`parking/${id}`);
export const getDrivers = () => api.get("drivers");
export const deleteDriver = (id) => api.delete(`drivers/${id}`);

// ── CAPTAINS (ADMIN & SUPER ADMIN APPROVAL) ─────────────────────
export const getAdminCaptains = () => api.get("admin/captains");
export const updateAdminCaptainStatus = (id, status, approvedBy = "Admin") =>
  api.patch(`admin/captains/${encodeURIComponent(id)}/status`, { status, approvedBy });

export default api;
