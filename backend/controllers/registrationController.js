
const mongoose = require("mongoose");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const User = require("../models/User");
const { canManageEvent } = require("../middleware/eventAuthorization");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 1. REGISTER FOR AN EVENT
const registerForEvent = async (req, res) => {
  try {
    const eventId = req.params.id;
    const studentId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        message: "Invalid event ID"
      });
    }

    const session = await mongoose.startSession();
    let registration;

    try {
      await session.withTransaction(async () => {
        const event = await Event.findById(eventId).session(session);

        if (!event || event.status === "cancelled") {
          const error = new Error("Event not available");
          error.statusCode = 404;
          throw error;
        }

        const now = new Date();
        if (event.date <= now) {
          const error = new Error("Event has already started or ended");
          error.statusCode = 400;
          throw error;
        }

        if (event.registrationDeadline <= now) {
          const error = new Error("Registration deadline has passed");
          error.statusCode = 400;
          throw error;
        }

        const existing = await Registration.findOne({
          student: studentId,
          event: eventId,
          status: "registered"
        }).session(session);

        if (existing) {
          const error = new Error("Already registered for this event");
          error.statusCode = 409;
          throw error;
        }

        const registeredCount = await Registration.countDocuments({
          event: eventId,
          status: "registered"
        }).session(session);

        await Event.updateOne(
          { _id: eventId },
          { $set: { registeredCount } },
          { session }
        );

        const reservedEvent = await Event.findOneAndUpdate(
          {
            _id: eventId,
            status: "upcoming",
            date: { $gt: now },
            registrationDeadline: { $gt: now },
            $expr: { $lt: ["$registeredCount", "$maxCapacity"] }
          },
          { $inc: { registeredCount: 1 } },
          { new: true, session }
        );

        if (!reservedEvent) {
          if (registeredCount >= event.maxCapacity) {
            const error = new Error("Event is full");
            error.statusCode = 400;
            throw error;
          }

          const error = new Error("Event is no longer accepting registrations");
          error.statusCode = 400;
          throw error;
        }

        [registration] = await Registration.create(
          [{ student: studentId, event: eventId }],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json({
      message: "Event registration successful",
      registration
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Already registered for this event"
      });
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }

    res.status(500).json({
      message: "Registration failed",
      error: error.message
    });
  }
};


// 2. GET LOGGED-IN STUDENT'S REGISTRATIONS
const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({
      student: req.user._id
    })
      .populate("event")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: registrations.length,
      registrations
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};


// 3. GET REGISTRATIONS FOR AN AUTHORIZED EVENT
const getEventRegistrations = async (req, res) => {
  try {
    const { id } = req.params;

    if (
      req.query.search !== undefined &&
      (typeof req.query.search !== "string" || req.query.search.length > 100)
    ) {
      return res.status(400).json({ message: "Invalid student search text" });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid event ID"
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    // Organizer can access only own event
    if (!canManageEvent(event, req.user)) {
      return res.status(403).json({
        message: "You are not authorized to view these registrations"
      });
    }

    let studentFilter = {};
    if (req.query.search) {
      const searchPattern = new RegExp(escapeRegex(req.query.search), "i");
      const matchingStudents = await User.find({
        role: "student",
        $or: [{ name: searchPattern }, { email: searchPattern }]
      }).select("_id");
      studentFilter.student = { $in: matchingStudents.map(({ _id }) => _id) };
    }

    const registrationFilter = {
      event: event._id,
      status: "registered"
    };
    const [registrations, totalRegistrations] = await Promise.all([
      Registration.find({ ...registrationFilter, ...studentFilter })
        .populate("student", "name email")
        .sort({ createdAt: -1 }),
      Registration.countDocuments(registrationFilter)
    ]);

    const availableSeats = Math.max(
      0,
      event.maxCapacity - totalRegistrations
    );

    res.status(200).json({
      event: {
        _id: event._id,
        title: event.title,
        venue: event.venue,
        date: event.date,
        maxCapacity: event.maxCapacity,
        status: event.status
      },
      totalRegistrations,
      availableSeats,
      registrations
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch event registrations",
      error: error.message
    });
  }
};


// 4. CANCEL OWN REGISTRATION
const cancelRegistration = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid registration ID"
      });
    }

    const session = await mongoose.startSession();
    let registration;

    try {
      await session.withTransaction(async () => {
        registration = await Registration.findById(req.params.id).session(session);

        if (!registration) {
          const error = new Error("Registration not found");
          error.statusCode = 404;
          throw error;
        }

        if (registration.student.toString() !== req.user._id.toString()) {
          const error = new Error("You cannot cancel another student's registration");
          error.statusCode = 403;
          throw error;
        }

        if (registration.status === "cancelled") {
          const error = new Error("Registration already cancelled");
          error.statusCode = 400;
          throw error;
        }

        const event = await Event.findById(registration.event).session(session);
        if (!event || event.date <= new Date()) {
          const error = new Error("Registration cancellation is not allowed");
          error.statusCode = 400;
          throw error;
        }

        const activeCount = await Registration.countDocuments({
          event: event._id,
          status: "registered"
        }).session(session);

        registration.status = "cancelled";
        await registration.save({ session });
        event.registeredCount = Math.max(0, activeCount - 1);
        await event.save({ session });
      });
    } finally {
      await session.endSession();
    }

    res.status(200).json({
      message: "Registration cancelled successfully",
      registration
    });

  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }

    res.status(500).json({
      message: error.message
    });
  }
};


// EXPORT CONTROLLERS
module.exports = {
  registerForEvent,
  getMyRegistrations,
  getEventRegistrations,
  cancelRegistration
};
