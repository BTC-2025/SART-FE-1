const mongoose = require("mongoose");
const Order = require("../models/order");
const MongoUser = require("../models/user");

const SART_BACKEND_URL = process.env.SART_BACKEND_URL || "http://localhost:5000";
const SERVICE_TYPES = [
  "RIDE",
  "CARRIER",
  "RENTAL",
  "PARKING",
  "VEHICLE_BUY",
  "DRIVER_HIRE",
];

function normalizeMongoOrder(o) {
  const obj = typeof o.toObject === "function" ? o.toObject() : o;
  const items = Array.isArray(obj.items) ? obj.items : [];
  const itemNames = items.map((it) => `${it.name || "Item"} x${it.quantity || 1}`).join(", ");
  return {
    id: String(obj._id),
    _id: String(obj._id),
    orderNumber: `KAN-${String(obj._id).slice(-8).toUpperCase()}`,
    serviceType: "VEHICLE_BUY",
    customerId: String(obj.userId || ""),
    customerName: obj.address?.fullName || obj.userId || "Customer",
    customerPhone: obj.address?.phone || "",
    businessId: String(obj.businessId || "platform"),
    businessName: "SART Store / Vehicles",
    summaryLine: itemNames || `${items.length} item(s)`,
    totalAmount: Number(obj.totalAmount || 0),
    paymentMethod: obj.paymentMethod || "COD",
    status: String(obj.status || "Pending").toUpperCase(),
    createdAt: obj.createdAt ? new Date(obj.createdAt).toISOString() : new Date().toISOString(),
    sourceTable: "MongoOrder",
    items,
    address: obj.address || {},
    serviceDetails: {
      items,
      address: obj.address || {},
      couponCode: obj.couponCode || "",
      couponDiscount: obj.couponDiscount || 0,
      paymentStatus: obj.paymentStatus || "",
      pickupLocation: obj.address?.city || "",
      dropLocation: obj.address?.currentAddress || obj.address?.city || "",
    },
  };
}

exports.getOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: -1 });
    res.status(200).json({ responseCode: 200, orders: orders });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({ error: "Failed to fetch orders" });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!id || !status) {
      return res
        .status(400)
        .json({ error: "Order ID and status are required" });
    }
    const updated = await Order.findByIdAndUpdate(
      id,
      { status },
      { new: true },
    );
    if (!updated) {
      return res.status(404).json({ error: "Order not found" });
    }
    res
      .status(200)
      .json({ message: "Order status updated successfully", order: updated });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ error: "Failed to update order status" });
  }
};

exports.getManagedOrders = async (req, res) => {
  try {
    const role = String(req.user?.role || req.query?.role || "ADMIN").toUpperCase();
    const businessId =
      role === "BUSINESS"
        ? String(req.user?.id || req.user?._id || "")
        : String(req.query?.businessId || "");

    const [mongoOrders, backendData] = await Promise.all([
      Order.find({}).sort({ createdAt: -1 }).catch(() => []),
      fetch(
        `${SART_BACKEND_URL}/api/orders/manage?role=${encodeURIComponent(role)}&businessId=${encodeURIComponent(businessId)}`,
      )
        .then((r) => (r.ok ? r.json() : { orders: [] }))
        .catch(() => ({ orders: [] })),
    ]);

    const normalizedMongo = (mongoOrders || []).map(normalizeMongoOrder);
    const backendOrders = Array.isArray(backendData?.orders) ? backendData.orders : [];

    let allOrders = [...backendOrders, ...normalizedMongo];
    if (role === "BUSINESS" && businessId) {
      allOrders = allOrders.filter((o) => String(o.businessId || "") === businessId);
    }

    // Resolve phone-only or demo fallback customerName values from MongoDB Users
    const needsNameLookup = (name) => {
      const s = String(name || "").trim();
      return (
        !s ||
        s.toLowerCase() === "alex carter" ||
        s.toLowerCase() === "customer" ||
        /^\+?\d[\d\s-]{6,16}$/.test(s)
      );
    };
    const phonesToLookup = Array.from(
      new Set(
        allOrders
          .filter((o) => needsNameLookup(o.customerName))
          .map((o) => String(o.customerPhone || o.customerName || "").replace(/\D/g, "").slice(-10))
          .filter((p) => p.length === 10),
      ),
    );
    if (phonesToLookup.length > 0) {
      const matchedUsers = await MongoUser.find({ phone: { $in: phonesToLookup } })
        .select("name phone")
        .lean()
        .catch(() => []);
      const nameByPhone = new Map();
      matchedUsers.forEach((u) => {
        const p10 = String(u.phone || "").replace(/\D/g, "").slice(-10);
        if (p10 && u.name) nameByPhone.set(p10, u.name);
      });
      allOrders = allOrders.map((o) => {
        if (needsNameLookup(o.customerName)) {
          const p10 = String(o.customerPhone || o.customerName || "").replace(/\D/g, "").slice(-10);
          const resolved = nameByPhone.get(p10);
          if (resolved) return { ...o, customerName: resolved };
        }
        return o;
      });
    }

    allOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const counts = { ALL: allOrders.length };
    SERVICE_TYPES.forEach((st) => {
      counts[st] = 0;
    });
    allOrders.forEach((o) => {
      const key = String(o.serviceType || "RIDE").toUpperCase();
      counts[key] = (counts[key] || 0) + 1;
    });

    let filtered = allOrders;
    const { serviceType, status, search } = req.query || {};
    if (serviceType && serviceType !== "ALL") {
      const target = String(serviceType).toUpperCase();
      filtered = filtered.filter((o) => String(o.serviceType).toUpperCase() === target);
    }
    if (status && status !== "ALL" && status !== "All") {
      const targetStatus = String(status).toUpperCase();
      filtered = filtered.filter((o) => String(o.status || "").toUpperCase() === targetStatus);
    }
    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      filtered = filtered.filter(
        (o) =>
          String(o.orderNumber || "").toLowerCase().includes(q) ||
          String(o.customerName || "").toLowerCase().includes(q) ||
          String(o.customerPhone || "").toLowerCase().includes(q) ||
          String(o.businessName || "").toLowerCase().includes(q) ||
          String(o.summaryLine || "").toLowerCase().includes(q) ||
          String(o.serviceDetails?.trackingId || "").toLowerCase().includes(q),
      );
    }

    const totalRevenue = allOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const deliveredCount = allOrders.filter((o) =>
      ["DELIVERED", "COMPLETED"].includes(String(o.status || "").toUpperCase()),
    ).length;
    const pendingCount = allOrders.filter((o) =>
      ["PENDING", "ACTIVE", "CONFIRMED", "BOOKED / ADVANCE PAID"].includes(
        String(o.status || "").toUpperCase(),
      ),
    ).length;

    return res.status(200).json({
      success: true,
      orders: filtered,
      counts,
      salesSummary: {
        totalRevenue,
        totalOrders: allOrders.length,
        deliveredCount,
        pendingCount,
      },
    });
  } catch (error) {
    console.error("[getManagedOrders] Error:", error);
    return res.status(500).json({ success: false, message: "Failed to load managed orders" });
  }
};

exports.updateManagedOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!id || !status) {
      return res.status(400).json({ success: false, message: "Order ID and status are required" });
    }

    if (mongoose.Types.ObjectId.isValid(id)) {
      const updatedMongo = await Order.findByIdAndUpdate(
        id,
        { status },
        { new: true },
      ).catch(() => null);
      if (updatedMongo) {
        return res.status(200).json({
          success: true,
          message: "Order status updated",
          order: normalizeMongoOrder(updatedMongo),
        });
      }
    }

    const upstream = await fetch(`${SART_BACKEND_URL}/api/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch (error) {
    console.error("[updateManagedOrderStatus] Error:", error);
    return res.status(500).json({ success: false, message: "Failed to update order status" });
  }
};

exports.deleteManagedOrder = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, message: "Order ID is required" });
    }

    if (mongoose.Types.ObjectId.isValid(id)) {
      const deletedMongo = await Order.findByIdAndDelete(id).catch(() => null);
      if (deletedMongo) {
        return res.status(200).json({
          success: true,
          message: "Order permanently deleted",
          id,
        });
      }
    }

    const upstream = await fetch(`${SART_BACKEND_URL}/api/orders/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch (error) {
    console.error("[deleteManagedOrder] Error:", error);
    return res.status(500).json({ success: false, message: "Failed to delete order" });
  }
};
