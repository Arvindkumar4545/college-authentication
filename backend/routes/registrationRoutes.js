
const express = require("express");
const router = express.Router();

const {
  getMyRegistrations,
  cancelRegistration
} = require("../controllers/registrationController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Student: View own registrations
router.get("/my", protect, authorizeRoles("student"), getMyRegistrations);

// Student: Cancel own registration
router.delete("/:id", protect, authorizeRoles("student"), cancelRegistration);

module.exports = router;
