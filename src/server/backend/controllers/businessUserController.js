const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const BusinessUser = require("../models/businessUser");

function hashPassword(pwd) {
  return crypto.createHash("sha256").update(String(pwd)).digest("hex");
}

function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

exports.registerPendingBusiness = async (req, res) => {
  try {
    const {
      accountType,
      businessType,
      firstName,
      lastName,
      fullName,
      businessName,
      phone,
      email,
      password,
      panNumber,
      gstin,
    } = req.body || {};

    const cleanPhone = normalizePhone(phone);
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanPhone || cleanPhone.length !== 10 || !cleanEmail) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit mobile number and email are required.",
      });
    }

    let user = await BusinessUser.findOne({
      $or: [{ email: cleanEmail }, { phone: cleanPhone }],
    });

    if (user) {
      user.accountType = accountType || user.accountType;
      user.businessType = businessType || user.businessType;
      user.firstName = firstName ?? user.firstName;
      user.lastName = lastName ?? user.lastName;
      user.fullName = fullName ?? user.fullName;
      user.businessName = businessName ?? user.businessName;
      user.phone = cleanPhone;
      user.email = cleanEmail;
      if (password) {
        user.password = hashPassword(password);
        user.currentPassword = String(password);
      }
      user.panNumber = panNumber ?? user.panNumber;
      user.gstin = gstin ?? user.gstin;
      user.approvalStatus = "pending";
      user.isVerified = false;
      await user.save();
    } else {
      user = await BusinessUser.create({
        accountType: accountType || "secondary",
        businessType: businessType || "Small Owners / Individual",
        firstName: firstName || "",
        lastName: lastName || "",
        fullName: fullName || `${firstName || ""} ${lastName || ""}`.trim(),
        businessName: businessName || "",
        phone: cleanPhone,
        email: cleanEmail,
        password: password ? hashPassword(password) : "",
        currentPassword: password ? String(password) : "",
        email: cleanEmail,
        panNumber: panNumber || "",
        gstin: gstin || "",
        approvalStatus: "pending",
        isVerified: false,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "Registration submitted! Waiting for Admin verification & approval before accessing the Business Dashboard.",
      businessUser: user,
    });
  } catch (error) {
    console.error("Error registering business user:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.loginBusinessUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Registered email and password are required.",
      });
    }

    const user = await BusinessUser.findOne({
      email: cleanEmail,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message:
          "No matching business account found for this email. Please register first.",
      });
    }

    let isMatch = false;
    if (!user.password && !user.currentPassword) {
      // First-time password setup for existing approved accounts
      user.password = hashPassword(password);
      user.currentPassword = String(password);
      await user.save();
      isMatch = true;
    } else {
      if (user.password) {
        isMatch = user.password === hashPassword(password) || user.password === String(password);
      }
      if (!isMatch && user.currentPassword) {
        isMatch = user.currentPassword === String(password);
      }
    }

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Registered email and password are required.",
      });
    }

    if (user.approvalStatus === "rejected") {
      return res.status(403).json({
        success: false,
        message: "Access denied by Admin. Please contact support.",
      });
    }

    if (user.approvalStatus !== "approved" && !user.isVerified) {
      return res.status(403).json({
        success: false,
        message:
          "Your business account is pending Admin verification/approval.",
      });
    }

    const secret =
      process.env.JWT_SECRET_USER ||
      process.env.JWT_SECRET ||
      "sart_business_secret_2026";
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        phone: user.phone,
        accountType: user.accountType,
        role: "business",
      },
      secret,
      { expiresIn: "7d" },
    );

    user.token = token;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Signed in successfully",
      token,
      authorization: `Bearer ${token}`,
      user: {
        id: user._id,
        name:
          user.fullName ||
          `${user.firstName} ${user.lastName}`.trim() ||
          user.businessName ||
          user.email.split("@")[0],
        email: user.email,
        phone: `+91 ${user.phone}`,
        mobile: `+91 ${user.phone}`,
        accountType: user.accountType,
        businessType: user.businessType,
        businessName: user.businessName,
        panNumber: user.panNumber,
        gstin: user.gstin,
        approvalStatus: user.approvalStatus,
      },
    });
  } catch (error) {
    console.error("Error logging in business user:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.getAllBusinessUsers = async (_req, res) => {
  try {
    const businessUsers = await BusinessUser.find({}).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      businessUsers,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch business users",
      error: error.message,
    });
  }
};

exports.approveBusinessUser = async (req, res) => {
  try {
    const user = await BusinessUser.findByIdAndUpdate(
      req.params.id,
      { approvalStatus: "approved", isVerified: true },
      { new: true },
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    return res.status(200).json({ success: true, businessUser: user });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.rejectBusinessUser = async (req, res) => {
  try {
    const user = await BusinessUser.findByIdAndUpdate(
      req.params.id,
      { approvalStatus: "rejected", isVerified: false },
      { new: true },
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    return res.status(200).json({ success: true, businessUser: user });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

exports.deleteBusinessUser = async (req, res) => {
  try {
    const user = await BusinessUser.findById(req.params.id);
    await BusinessUser.findByIdAndDelete(req.params.id);

    if (user) {
      try {
        const Products = require("../models/products");
        const matchOr = [{ partnerId: String(user._id) }, { businessUserId: String(user._id) }];
        if (user.email) {
          matchOr.push(
            { sellerEmail: user.email },
            { ownerEmail: user.email },
            { createdBy: user.email },
            { email: user.email }
          );
        }
        await Products.deleteMany({ $or: matchOr }).catch(() => {});
      } catch {
        // ignore if Products model unavailable
      }
      fetch("http://127.0.0.1:5000/api/business/cleanup-owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: String(user._id),
          email: user.email || "",
          phone: user.phone || "",
        }),
      }).catch(() => {});
    }

    return res.status(200).json({ success: true, message: "Business user and associated vehicles deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
