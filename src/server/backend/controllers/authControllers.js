const Admin = require('../models/admin');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { generateToken, validateCredentials } = require("../middleware/authMiddleware");

exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!password) {
      return res.status(200).json({
        responseCode: 401,
        message: 'Password is required',
      });
    }
    if (!phone) {
      return res.status(200).json({
        responseCode: 401,
        message: 'Phone is required',
      });
    }
    if (!normalizedEmail) {
      return res.status(200).json({
        responseCode: 401,
        message: 'Email is required',
      });
    }

    const adminCount = await Admin.countDocuments();
    if (adminCount >= 3) {
      return res.status(400).json({
        responseCode: 400,
        message: 'Maximum limit of 3 admins reached',
      });
    }

    const existingTable = await Admin.findOne({
      $or: [{ email: normalizedEmail }, { phone }],
    });

    if (existingTable) {
      return res.status(200).json({
        responseCode: 401,
        message: 'Admin with this email or phone already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new Admin({ name, email: normalizedEmail, password: hashedPassword, phone });
    await user.save();

    res.status(201).json({ responseCode: 201, message: "registered successfully" });
  } catch (error) {
    res.status(500).json({ error: 'Failed to register Member' });
  }
};

exports.adminLogin = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(503).json({
        responseCode: 503,
        error: 'Admin authentication is not configured. Set JWT_SECRET.',
      });
    }

    const { email, password } = req.body;

    const user = await validateCredentials(email, password);
    if (!user) {
      return res.status(200).json({ responseCode: 401, error: 'Invalid credentials or not an admin' });
    }

    const token = generateToken(user);
    res.status(200).json({
      responseCode: 200,
      token,
      admin: { id: user._id, name: user.name, email: user.email },
      message: 'Admin logged in successfully',
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(200).json({ responseCode: 401, error: 'Failed to log in' });
  }
};

exports.getAdminMe = async (req, res) => {
  try {
    const adminId = req.user?.id || req.user?._id;
    if (!adminId) return res.status(401).json({ error: 'Unauthorized' });
    const user = await Admin.findById(adminId).select('_id name email');
    if (!user) return res.status(404).json({ error: 'Admin not found' });
    return res.status(200).json({
      success: true,
      admin: { id: user._id, name: user.name, email: user.email },
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch admin profile' });
  }
};
