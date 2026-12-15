
const mongoose = require("mongoose");

// Membership Plan Schema
const membershipPlanSchema = new mongoose.Schema(
  {
    // Name of the membership plan
    name: {
      type: String,
      required: [true, "Plan name is required"],
      trim: true,
    },

    // Short description of the plan
    description: {
      type: String,
      trim: true,
      default: "",
    },

    // Membership duration in days
    durationDays: {
      type: Number,
      required: [true, "Plan duration is required"],
      min: [1, "Duration must be at least 1 day"],
    },

    // Membership price
    price: {
      type: Number,
      required: [true, "Plan price is required"],
      min: [0, "Price cannot be negative"],
    },

    // Features included in this plan
    features: {
      type: [String],
      default: [],
    },

    // Admin can activate or deactivate a plan
    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  {
    // Automatically creates createdAt and updatedAt
    timestamps: true,
  }
);

// Export the model
module.exports =
  mongoose.models.MembershipPlan ||
  mongoose.model("MembershipPlan", membershipPlanSchema);
