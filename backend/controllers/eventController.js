
const Event = require("../models/Event");
const mongoose = require("mongoose");
const User = require("../models/User");
const Registration = require("../models/Registration");
const { canManageEvent } = require("../middleware/eventAuthorization");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 1. CREATE EVENT
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      venue,
      date,
      registrationDeadline,
      maxCapacity
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !venue ||
      !date ||
      !registrationDeadline ||
      maxCapacity === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required event details"
      });
    }

    const eventDate = new Date(date);
    const deadline = new Date(registrationDeadline);
    const capacity = Number(maxCapacity);

    if (
      isNaN(eventDate.getTime()) ||
      isNaN(deadline.getTime())
    ) {
      return res.status(400).json({
        message: "Invalid event date or registration deadline"
      });
    }

    if (eventDate <= new Date()) {
      return res.status(400).json({
        message: "Event date must be in the future"
      });
    }

    if (deadline <= new Date()) {
      return res.status(400).json({
        message: "Registration deadline must be in the future"
      });
    }

    if (deadline >= eventDate) {
      return res.status(400).json({
        message: "Registration deadline must be before event date"
      });
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({
        message: "Capacity must be a positive integer"
      });
    }

    const event = await Event.create({
      title,
      description,
      category,
      venue,
      date: eventDate,
      registrationDeadline: deadline,
      maxCapacity: capacity,
      createdBy: req.user._id
    });

    res.status(201).json({
      message: "Event created successfully",
      event
    });

  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({
      message: "Failed to create event",
      error: error.message
    });
  }
};


// 2. GET ALL EVENTS + SEARCH + FILTER
const getEvents = async (req, res) => {
  try {
    const { search, category, date, type, status } = req.query;
    const filters = { search, category, date, type, status };
    if (Object.values(filters).some((value) =>
      value !== undefined && typeof value !== "string"
    )) {
      return res.status(400).json({ message: "Event filters must be text values" });
    }

    if (search && search.length > 100) {
      return res.status(400).json({ message: "Search text is too long" });
    }

    let filter = {};

    if (search) {
      const searchPattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: searchPattern }, { category: searchPattern }];
    }

    if (category) {
      filter.category = {
        $regex: escapeRegex(category),
        $options: "i"
      };
    }

    if (date) {
      const selectedDate = new Date(date);

      if (isNaN(selectedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid search date"
        });
      }

      const nextDate = new Date(selectedDate);
      nextDate.setDate(nextDate.getDate() + 1);

      filter.$and = [{ date: { $gte: selectedDate, $lt: nextDate } }];
    }

    if (type === "upcoming") {
      filter.$and = [
        ...(filter.$and || []),
        { date: { $gte: new Date() } }
      ];
    } else if (type === "past") {
      filter.$and = [
        ...(filter.$and || []),
        { date: { $lt: new Date() } }
      ];
    } else if (type && !["upcoming", "past"].includes(type)) {
      return res.status(400).json({
        message: "Invalid event type"
      });
    }

    if (status) {
      if (!["upcoming", "cancelled"].includes(status)) {
        return res.status(400).json({
          message: "Invalid event status"
        });
      }

      filter.status = status;
    } else {
      filter.status = { $ne: "cancelled" };
    }

    const events = await Event.find(filter)
      .populate("createdBy", "name email")
      .sort({ date: 1 });

    res.status(200).json({
      count: events.length,
      events
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch events",
      error: error.message
    });
  }
};


// 3. GET ORGANIZER'S AUTHORIZED EVENTS / ADMIN ALL EVENTS
const getMyEvents = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "organizer") {
      filter = {
        $or: [
          { createdBy: req.user._id },
          { authorizedOrganizers: req.user._id }
        ]
      };
    }

    const events = await Event.find(filter)
      .populate("createdBy", "name email")
      .populate("authorizedOrganizers", "name email")
      .sort({ date: 1 });

    res.status(200).json({
      count: events.length,
      events
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch your events",
      error: error.message
    });
  }
};


// 4. GET SINGLE EVENT
const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid event ID"
      });
    }

    const event = await Event.findById(id)
      .populate("createdBy", "name email");

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    const registeredCount = await Registration.countDocuments({
      event: event._id,
      status: "registered"
    });
    event.registeredCount = registeredCount;

    res.status(200).json({
      event,
      availableSeats: Math.max(0, event.maxCapacity - registeredCount)
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch event",
      error: error.message
    });
  }
};


// 5. UPDATE EVENT
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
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

    if (!canManageEvent(event, req.user)) {
      return res.status(403).json({
        message: "You are not authorized to update this event"
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        message: "Cancelled events cannot be updated"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "venue",
      "date",
      "registrationDeadline",
      "maxCapacity"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (updates.date !== undefined) {
      updates.date = new Date(updates.date);

      if (isNaN(updates.date.getTime())) {
        return res.status(400).json({
          message: "Invalid event date"
        });
      }
    }

    if (updates.registrationDeadline !== undefined) {
      updates.registrationDeadline = new Date(
        updates.registrationDeadline
      );

      if (isNaN(updates.registrationDeadline.getTime())) {
        return res.status(400).json({
          message: "Invalid registration deadline"
        });
      }
    }

    if (updates.maxCapacity !== undefined) {
      updates.maxCapacity = Number(updates.maxCapacity);

      if (
        !Number.isInteger(updates.maxCapacity) ||
        updates.maxCapacity < 1
      ) {
        return res.status(400).json({
          message: "Capacity must be a positive integer"
        });
      }
    }

    const finalDate = updates.date || event.date;
    const finalDeadline =
      updates.registrationDeadline || event.registrationDeadline;

    if (finalDate <= new Date()) {
      return res.status(400).json({
        message: "Event date must be in the future"
      });
    }

    if (
      updates.registrationDeadline !== undefined &&
      updates.registrationDeadline <= new Date() &&
      updates.registrationDeadline.getTime() !== event.registrationDeadline.getTime()
    ) {
      return res.status(400).json({
        message: "Registration deadline must be in the future"
      });
    }

    if (finalDeadline >= finalDate) {
      return res.status(400).json({
        message: "Registration deadline must be before event date"
      });
    }

    if (updates.maxCapacity !== undefined) {
      const activeRegistrations = await Registration.countDocuments({
        event: event._id,
        status: "registered"
      });

      if (updates.maxCapacity < activeRegistrations) {
        return res.status(400).json({
          message: "Capacity cannot be lower than the current registrations"
        });
      }

      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: event._id,
          registeredCount: event.registeredCount
        },
        { $set: { ...updates, registeredCount: activeRegistrations } },
        { new: true, runValidators: true }
      );

      if (!updatedEvent) {
        return res.status(409).json({
          message: "Event registrations changed while updating capacity. Please retry."
        });
      }

      return res.status(200).json({
        message: "Event updated successfully",
        event: updatedEvent
      });
    }

    Object.assign(event, updates);
    await event.save();

    res.status(200).json({
      message: "Event updated successfully",
      event
    });

  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({
      message: "Failed to update event",
      error: error.message
    });
  }
};


// 6. CANCEL EVENT
const cancelEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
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

    if (!canManageEvent(event, req.user)) {
      return res.status(403).json({
        message: "You are not authorized to cancel this event"
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        message: "Event is already cancelled"
      });
    }

    event.status = "cancelled";
    await event.save();

    res.status(200).json({
      message: "Event cancelled successfully",
      event
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to cancel event",
      error: error.message
    });
  }
};

const authorizeOrganizers = async (req, res) => {
  try {
    const { id } = req.params;
    const { organizerIds } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid event ID" });
    }

    if (!Array.isArray(organizerIds) ||
      organizerIds.some((organizerId) => !mongoose.isValidObjectId(organizerId))) {
      return res.status(400).json({
        message: "organizerIds must be an array of valid user IDs"
      });
    }

    const uniqueIds = [...new Set(organizerIds.map(String))];
    const organizers = await User.find({
      _id: { $in: uniqueIds },
      role: "organizer"
    }).select("_id");

    if (organizers.length !== uniqueIds.length) {
      return res.status(400).json({
        message: "Every assigned user must be an existing organizer"
      });
    }

    const event = await Event.findByIdAndUpdate(
      id,
      { $set: { authorizedOrganizers: organizers.map(({ _id }) => _id) } },
      { new: true, runValidators: true }
    ).populate("authorizedOrganizers", "name email");

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    return res.status(200).json({
      message: "Event organizer access updated",
      event
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update event organizer access",
      error: error.message
    });
  }
};


// EXPORT CONTROLLERS
module.exports = {
  createEvent,
  getEvents,
  getMyEvents,
  getEventById,
  updateEvent,
  cancelEvent,
  authorizeOrganizers
};
