
const User = require("../models/User");
const Event = require("../models/Event");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Generate JWT Token
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// STUDENT REGISTER
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = typeof email === "string" ? email.toLowerCase().trim() : "";

    // Check required fields
    if (
      typeof name !== "string" ||
      !name.trim() ||
      !isValidEmail(normalizedEmail) ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: "Name, a valid email and a password of at least 6 characters are required"
      });
    }

    // Check existing user
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Create student
    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: "student"
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token: generateToken(user._id, user.role)
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({
      message: "Registration failed",
      error: error.message
    });
  }
};

// USER LOGIN
const loginUser = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    if (role !== undefined && !["student", "organizer", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid account type" });
    }

    // Find user
    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);

    if (!isMatch || (role && user.role !== role)) {
      return res.status(401).json({
        message: "Invalid email, password or account type"
      });
    }

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      token: generateToken(user._id, user.role)
    });

  } catch (error) {
    res.status(500).json({
      message: "Login failed",
      error: error.message
    });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select("name email role createdAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({ count: users.length, users });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch users",
      error: error.message
    });
  }
};

const createManagedUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = typeof email === "string" ? email.toLowerCase().trim() : "";

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !isValidEmail(normalizedEmail) ||
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        message: "Name, a valid email and a password of at least 6 characters are required"
      });
    }

    if (!["organizer", "admin"].includes(role)) {
      return res.status(400).json({
        message: "Administrators can create organizer or administrator accounts"
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role
    });

    return res.status(201).json({
      message: `${role === "admin" ? "Administrator" : "Organizer"} account created`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered" });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({
      message: "Failed to create account",
      error: error.message
    });
  }
};

const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (!["student", "organizer", "admin"].includes(role)) {
      return res.status(400).json({
        message: "Role must be student, organizer or admin"
      });
    }

    if (id === req.user._id.toString() && role !== "admin") {
      return res.status(400).json({
        message: "You cannot remove your own administrator access"
      });
    }

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({ message: "User not found" });
    }

    if (target.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: "The last administrator cannot be demoted"
        });
      }
    }

    target.role = role;
    await target.save();

    if (role !== "organizer") {
      await Event.updateMany(
        { authorizedOrganizers: target._id },
        { $pull: { authorizedOrganizers: target._id } }
      );
    }

    return res.status(200).json({
      message: "User role updated",
      user: {
        id: target._id,
        name: target.name,
        email: target.email,
        role: target.role
      }
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update user role",
      error: error.message
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUsers,
  createManagedUser,
  updateUserRole
};
