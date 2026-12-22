
const express = require("express");
const router = express.Router();

const {
  createEvent,
  getEvents,
  getMyEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  authorizeOrganizers
} = require("../controllers/eventController");

const {
  registerForEvent,
  getEventRegistrations
} = require("../controllers/registrationController");

const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Public routes
router.get("/", getEvents);

// Organizer/Admin: Get own events or all events (admin)
router.get(
  "/my",
  protect,
  authorizeRoles("organizer", "admin"),
  getMyEvents
);

// Student registration
router.post(
  "/:id/register",
  protect,
  authorizeRoles("student"),
  registerForEvent
);

// Organizer: View registered students
router.get(
  "/:id/registrations",
  protect,
  authorizeRoles("organizer", "admin"),
  getEventRegistrations
);

// Organizer/Admin: Event management
router.post(
  "/",
  protect,
  authorizeRoles("organizer", "admin"),
  createEvent
);

router.get("/:id", getEventById);

router.put(
  "/:id",
  protect,
  authorizeRoles("organizer", "admin"),
  updateEvent
);

router.patch(
  "/:id/cancel",
  protect,
  authorizeRoles("organizer", "admin"),
  cancelEvent
);

router.put(
  "/:id/organizers",
  protect,
  authorizeRoles("admin"),
  authorizeOrganizers
);

module.exports = router;
