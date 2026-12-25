
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        // Booking karne wala member
        member: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        // Member ne kis gym class ko book kiya
        gymClass: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "GymClass",
            required: true
        },

        // Booking ki date
        bookingDate: {
            type: Date,
            default: Date.now
        },

        // Booking ki current status
        status: {
            type: String,
            enum: ["Booked", "Cancelled"],
            default: "Booked"
        },

        // Booking cancel hone ka time
        cancelledAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Same member ki same class mein duplicate booking prevent karna
bookingSchema.index(
    { member: 1, gymClass: 1 },
    { unique: true }
);

// Class ki bookings efficiently retrieve karna
bookingSchema.index({ gymClass: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
