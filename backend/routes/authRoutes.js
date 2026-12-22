
const express = require("express");

const router = express.Router();

const {
  registerUser,
  loginUser,
  getUsers,
  createManagedUser,
  updateUserRole
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Public routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected route
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    message: "Profile accessed successfully",
    user: req.user
  });
});

// Admin only test route
router.get(
  "/admin-test",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.json({
      message: "Welcome Admin!"
    });
  }
);

router.get(
  "/users",
  protect,
  authorizeRoles("admin"),
  getUsers
);

router.post(
  "/users",
  protect,
  authorizeRoles("admin"),
  createManagedUser
);

router.patch(
  "/users/:id/role",
  protect,
  authorizeRoles("admin"),
  updateUserRole
);

module.exports = router;
