
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    venue: {
      type: String,
      required: true,
      trim: true
    },

    date: {
      type: Date,
      required: true
    },

    registrationDeadline: {
      type: Date,
      required: true
    },

    maxCapacity: {
      type: Number,
      required: true,
      min: 1
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    authorizedOrganizers: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }],

    registeredCount: {
      type: Number,
      default: 0,
      min: 0
    },

    status: {
      type: String,
      enum: ["upcoming", "cancelled"],
      default: "upcoming"
    }
  },
  {
    timestamps: true
  }
);

// Validate event dates
eventSchema.pre("validate", function () {
  if (
    this.date &&
    this.registrationDeadline &&
    this.registrationDeadline >= this.date
  ) {
    this.invalidate(
      "registrationDeadline",
      "Registration deadline must be before event date"
    );
  }
});

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
