
const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true
    },

    status: {
      type: String,
      enum: ["registered", "cancelled"],
      default: "registered"
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate active registrations.
// A student can register again after cancelling.
registrationSchema.index(
  { student: 1, event: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "registered"
    }
  }
);

registrationSchema.index({ event: 1, status: 1 });

const Registration = mongoose.model(
  "Registration",
  registrationSchema
);

module.exports = Registration;
