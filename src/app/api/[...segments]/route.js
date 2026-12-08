import "../../../server/env.mjs";
import { connectDatabase } from "../../../server/db";
import adminAuth from "../../../server/backend/middleware/authMiddleware";
import adminAuthController from "../../../server/backend/controllers/authControllers";
import userController from "../../../server/backend/controllers/userController";
import menuController from "../../../server/backend/controllers/menuControllers";
import categoryController from "../../../server/backend/controllers/categoriesControllers";
import subcategoryController from "../../../server/backend/controllers/subCategoriesControllers";
import subsubcategoryController from "../../../server/backend/controllers/sub-subCategoriesControllers";
import orderController from "../../../server/backend/controllers/orderController";
import kitchenController from "../../../server/backend/controllers/getOrderKitchen";
import couponController from "../../../server/backend/controllers/couponcodeController";
import addressController from "../../../server/backend/controllers/address";
import reviewController from "../../../server/backend/controllers/review";
import logoController from "../../../server/backend/controllers/logoController";
import seoController from "../../../server/backend/controllers/seo";
import pincodeController from "../../../server/backend/controllers/pinController";
import swiperController from "../../../server/backend/controllers/swiperController";
import superAdminAuthController from "../../../server/backend/superadmin/controllers/authController";
import superAdminDashboardController from "../../../server/backend/superadmin/controllers/dashboardController";
import specialCouponController from "../../../server/backend/superadmin/controllers/specialCouponController";
import superAdminAuth from "../../../server/backend/superadmin/middleware/authMiddleware";
import rateLimiter from "../../../server/backend/superadmin/middleware/rateLimiter";
import validators from "../../../server/backend/superadmin/middleware/validate";
import cloudinary from "../../../server/backend/cloudnaryConfig";

const adminOnly = [adminAuth.verifyToken, adminAuth.isAdmin];
const superAdminOnly = [superAdminAuth.verifyJWT, superAdminAuth.isSuperAdmin];

const routes = [
  ["GET", "", (req, res) => res.json({ message: "API is running" })],
  ["POST", "admin/register", adminAuthController.registerAdmin],
  ["POST", "admin/login", adminAuthController.adminLogin],

  ["GET", "user/all", userController.getAllusers, adminOnly],
  ["DELETE", "user/:id", userController.deleteUserById, adminOnly],

  ["POST", "upload", uploadImage, adminOnly],

  ["POST", "product/create", menuController.createProduct, adminOnly],
  ["PUT", "product/update/:id", menuController.updatedProduct, adminOnly],
  ["DELETE", "product/delete/:id", menuController.deleteProduct, adminOnly],
  ["GET", "product/search", menuController.search],
  ["GET", "product/all", menuController.getProducts],
  ["GET", "product/:id", menuController.getByProduct],
  ["GET", "products/sub-subcategory/:subSubcategoryId", menuController.getProductsBySubsubcategoryId],

  ["POST", "offer/create", menuController.createOffer, adminOnly],
  ["GET", "offer", menuController.getOffer],
  ["PUT", "offer/update/:id", menuController.updateOffer, adminOnly],
  ["DELETE", "offer/delete/:id", menuController.deleteOffer, adminOnly],

  ["POST", "category/create", categoryController.createCategory, adminOnly],
  ["PUT", "category/update/:id", categoryController.updateCategory, adminOnly],
  ["DELETE", "category/delete/:id", categoryController.deleteCategory, adminOnly],
  ["GET", "category/all", categoryController.getCategories],
  ["GET", "category/:id", categoryController.getCategory],

  ["POST", "subcategory/create", subcategoryController.createSubCategory, adminOnly],
  ["PUT", "subcategory/update/:id", subcategoryController.updateSubCategory, adminOnly],
  ["DELETE", "subcategory/delete/:id", subcategoryController.deleteSubCategory, adminOnly],
  ["GET", "subcategory/all", subcategoryController.getSubCategories],
  ["GET", "subcategory/:id", subcategoryController.getSubCategory],

  ["POST", "sub-subcategory/create", subsubcategoryController.createSub_SubCategory, adminOnly],
  ["PUT", "sub-subcategory/update/:id", subsubcategoryController.updateSub_SubCategory, adminOnly],
  ["DELETE", "sub-subcategory/delete/:id", subsubcategoryController.deleteSub_SubCategory, adminOnly],
  ["GET", "sub-subcategory/all", subsubcategoryController.getSub_SubCategories],
  ["GET", "sub-subcategory/:id", subsubcategoryController.getSub_SubCategory],

  ["GET", "order/stats", orderController.getStats, adminOnly],
  ["GET", "kitchen/orders", kitchenController.getOrders, adminOnly],
  ["PUT", "kitchen/order/status/:id", kitchenController.updateOrderStatus, adminOnly],

  ["POST", "coupon/create", couponController.createCoupon, adminOnly],
  ["GET", "coupon/all", couponController.getCoupons],
  ["DELETE", "coupon/delete/:id", couponController.deleteCoupon, adminOnly],

  ["GET", "address/all/data", addressController.getAllAddress, adminOnly],
  ["DELETE", "address/delete/:id", addressController.deleteAddress],

  ["POST", "review/add", reviewController.addReview],
  ["GET", "review/all/data", reviewController.getAllReviews, adminOnly],
  ["PUT", "review/update/:id", reviewController.updateReview],
  ["DELETE", "review/delete/:id", reviewController.deleteReview, adminOnly],

  ["POST", "logo/create", logoController.CreateLogo, adminOnly],
  ["GET", "logo", logoController.GetLogo],
  ["PUT", "logo/update/:id", logoController.UpdateLogo, adminOnly],
  ["DELETE", "logo/delete/:id", logoController.DeleteLogo, adminOnly],

  ["POST", "seo/create", seoController.CreateSeo, adminOnly],
  ["GET", "seo/all", seoController.GetSeo],
  ["GET", "seo/:id", seoController.GetSeoById],
  ["PUT", "seo/update/:id", seoController.UpdateSeo, adminOnly],
  ["DELETE", "seo/delete/:id", seoController.DeleteSeo, adminOnly],

  ["POST", "pincode/create", pincodeController.createPinCode, adminOnly],
  ["GET", "pincode/all", pincodeController.getPincode],
  ["PUT", "pincode/update/:id", pincodeController.updatePinCode, adminOnly],
  ["DELETE", "pincode/delete/:id", pincodeController.deletePinCode, adminOnly],

  ["POST", "swiper/create", swiperController.createSwiper, adminOnly],
  ["GET", "swiper/all", swiperController.getSwipers],
  ["DELETE", "swiper/delete/:id", swiperController.deleteSwiper, adminOnly],

  ["POST", "superadmin/auth/register", superAdminAuthController.register, [rateLimiter.forgotPasswordRateLimiter, validators.validateRegisterInit]],
  ["POST", "superadmin/auth/register/verify-otp", superAdminAuthController.verifyRegisterOtp, [validators.validateRegisterOtp]],
  ["POST", "superadmin/auth/login", superAdminAuthController.login, [rateLimiter.loginRateLimiter, validators.validateLogin]],
  ["POST", "superadmin/auth/login/verify-otp", superAdminAuthController.verifyLoginOtp, [rateLimiter.loginRateLimiter, validators.validateLoginOtp]],
  ["POST", "superadmin/auth/refresh-token", superAdminAuthController.refreshToken],
  ["POST", "superadmin/auth/forgot-password", superAdminAuthController.forgotPassword, [rateLimiter.forgotPasswordRateLimiter, validators.validateIdentifier]],
  ["POST", "superadmin/auth/reset-password", superAdminAuthController.resetPassword, [validators.validateResetPasswordWithOtp]],
  ["POST", "superadmin/auth/logout", superAdminAuthController.logout, superAdminOnly],
  ["GET", "superadmin/auth/me", superAdminAuthController.getProfile, superAdminOnly],

  ["POST", "superadmin/coupons", specialCouponController.createCoupon, [...superAdminOnly, validators.validateCoupon]],
  ["GET", "superadmin/coupons", specialCouponController.getCoupons, superAdminOnly],
  ["GET", "superadmin/coupons/:id", specialCouponController.getCouponById, superAdminOnly],
  ["PUT", "superadmin/coupons/:id", specialCouponController.updateCoupon, superAdminOnly],
  ["DELETE", "superadmin/coupons/:id", specialCouponController.deleteCoupon, superAdminOnly],

  ["GET", "superadmin/dashboard/users", superAdminDashboardController.getAllUsers, superAdminOnly],
  ["GET", "superadmin/dashboard/orders", superAdminDashboardController.getAllOrders, superAdminOnly],
  ["PUT", "superadmin/dashboard/orders/:id/status", superAdminDashboardController.updateOrderStatus, superAdminOnly],
  ["GET", "superadmin/dashboard/coupons/usage", superAdminDashboardController.getCouponUsageReport, superAdminOnly],
];

function findRoute(method, path) {
  for (const [routeMethod, template, controller, middleware = []] of routes) {
    if (method !== routeMethod) continue;

    const expected = template.split("/").filter(Boolean);
    const actual = path.split("/").filter(Boolean);
    if (expected.length !== actual.length) continue;

    const params = {};
    let matches = true;
    for (let index = 0; index < expected.length; index += 1) {
      const segment = expected[index];
      if (segment.startsWith(":")) {
        const key = segment.slice(1);
        const value = decodeURIComponent(actual[index]);
        params[key] = value;
        if (template === "category/:id") params.categoryId = value;
      } else if (segment !== actual[index]) {
        matches = false;
        break;
      }
    }

    if (matches) return { controller, middleware, params };
  }
  return null;
}

function createResponse() {
  let statusCode = 200;
  let payload;
  const headers = new Headers();

  return {
    get statusCode() {
      return statusCode;
    },
    get payload() {
      return payload;
    },
    headers,
    status(code) {
      statusCode = code;
      return this;
    },
    json(value) {
      payload = value;
      return this;
    },
    send(value) {
      payload = value;
      return this;
    },
    setHeader(name, value) {
      headers.set(name, String(value));
    },
  };
}

async function uploadImage(req, res) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded. Send an image using the 'file' field.",
    });
  }
  if (!req.file.mimetype.startsWith("image/")) {
    return res.status(400).json({ success: false, message: "Only image files are allowed." });
  }

  const missingCloudinaryConfig = [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ].filter((key) => !process.env[key]);
  if (missingCloudinaryConfig.length > 0) {
    return res.status(503).json({
      success: false,
      message: `Image uploads are not configured. Set ${missingCloudinaryConfig.join(", ")}.`,
    });
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "kanchira-uploads",
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, uploaded) => (error ? reject(error) : resolve(uploaded)),
    );
    stream.end(req.file.buffer);
  });

  return res.status(200).json({
    success: true,
    message: "Image uploaded successfully!",
    imageUrl: result.secure_url,
    publicId: result.public_id,
  });
}

async function parseRequestBody(request, req) {
  if (request.method === "GET" || request.method === "HEAD") {
    req.body = {};
    return;
  }

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    if (file && typeof file.arrayBuffer === "function") {
      req.file = {
        buffer: Buffer.from(await file.arrayBuffer()),
        originalname: file.name,
        mimetype: file.type,
        size: file.size,
      };
    }
    req.body = {};
    return;
  }

  if (contentType.includes("application/json")) {
    req.body = await request.json();
    return;
  }

  req.body = {};
}

async function handle(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  const route = findRoute(request.method, path);
  if (!route) {
    return Response.json({ message: "API route not found" }, { status: 404 });
  }

  const response = createResponse();
  const req = {
    method: request.method,
    path: `/${path}`,
    params: route.params,
    query: Object.fromEntries(url.searchParams.entries()),
    headers: {
      authorization: request.headers.get("authorization"),
    },
    ip: request.headers.get("x-forwarded-for") || "unknown",
    connection: { remoteAddress: "unknown" },
  };

  try {
    await parseRequestBody(request, req);
    await connectDatabase();

    for (const middleware of route.middleware) {
      let advanced = false;
      await middleware(req, response, () => {
        advanced = true;
      });
      if (!advanced) {
        return Response.json(response.payload || { message: "Request rejected" }, {
          status: response.statusCode,
          headers: response.headers,
        });
      }
    }

    await route.controller(req, response);
    if (response.payload === undefined) {
      throw new Error("API controller completed without a response.");
    }
    return Response.json(response.payload, {
      status: response.statusCode,
      headers: response.headers,
    });
  } catch (error) {
    console.error(`[Next API] ${request.method} ${url.pathname} failed:`, error);
    if (error instanceof Error && error.message.includes("must be configured")) {
      return Response.json(
        { message: "MongoDB is not configured. Set MONGO_URI or MONGODB_URI in .env.local." },
        { status: 503 },
      );
    }
    if (error instanceof Error && error.name === "MongooseServerSelectionError") {
      return Response.json({ message: "MongoDB connection failed." }, { status: 503 });
    }
    return Response.json({ message: "Internal server error" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
