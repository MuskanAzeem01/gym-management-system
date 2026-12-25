
const mongoose = require("mongoose");

const Booking = require("../models/booking");
const GymClass = require("../models/gymClass");
const Membership = require("../models/membership");
const User = require("../models/user");

// Check whether a class is still in the future
const isClassInFuture = (gymClass) => {
    const classDate = new Date(gymClass.date);
    const [hours, minutes] = gymClass.startTime.split(":").map(Number);

    classDate.setUTCHours(hours, minutes, 0, 0);

    return classDate > new Date();
};

// Create a new class booking
const createBooking = async (memberId, classId) => {
    const mongoSession = await mongoose.startSession();

    try {
        let createdBooking;

        await mongoSession.withTransaction(async () => {
            // Verify member account
            const member = await User.findById(memberId)
                .session(mongoSession);

            if (!member || member.role !== "member" || !member.isActive) {
                throw new Error("Active member account not found");
            }

            // Verify class exists
            const gymClass = await GymClass.findById(classId)
                .session(mongoSession);

            if (!gymClass || gymClass.status !== "Scheduled") {
                throw new Error("Scheduled gym class not found");
            }

            // Check class date and time
            if (!isClassInFuture(gymClass)) {
                throw new Error("This class is no longer available for booking");
            }

            // Verify active membership covers the class date
            const membership = await Membership.findOne({
                member: memberId,
                status: "Active",
                startDate: { $lte: gymClass.date },
                endDate: { $gte: gymClass.date }
            }).session(mongoSession);

            if (!membership) {
                throw new Error("An active membership is required to book a class");
            }

            // Find any previous booking for this member and class
            const existingBooking = await Booking.findOne({
                member: memberId,
                gymClass: classId
            }).session(mongoSession);

            // Prevent duplicate active booking
            if (existingBooking && existingBooking.status === "Booked") {
                throw new Error("You have already booked this class");
            }

            // Atomically reserve one available seat
            const availableClass = await GymClass.findOneAndUpdate(
                {
                    _id: classId,
                    status: "Scheduled",
                    $expr: {
                        $lt: [
                            { $ifNull: ["$bookedCount", 0] },
                            "$capacity"
                        ]
                    }
                },
                {
                    $inc: { bookedCount: 1 }
                },
                {
                    new: true,
                    session: mongoSession
                }
            );

            if (!availableClass) {
                throw new Error("This class is fully booked or unavailable");
            }

            if (existingBooking) {
                // Reactivate previously cancelled booking
                createdBooking = await Booking.findOneAndUpdate(
                    {
                        _id: existingBooking._id,
                        status: "Cancelled"
                    },
                    {
                        $set: {
                            status: "Booked",
                            bookingDate: new Date(),
                            cancelledAt: null
                        }
                    },
                    {
                        new: true,
                        runValidators: true,
                        session: mongoSession
                    }
                );

                if (!createdBooking) {
                    throw new Error("Booking could not be reactivated");
                }
            } else {
                // Create a new booking
                const booking = await Booking.create(
                    [{
                        member: memberId,
                        gymClass: classId
                    }],
                    { session: mongoSession }
                );

                createdBooking = booking[0];
            }
        });

        return createdBooking;
    } finally {
        await mongoSession.endSession();
    }
};

// Get all bookings (Admin)
const getAllBookings = async () => {
    return await Booking.find()
        .populate("member", "name email phone")
        .populate({
            path: "gymClass",
            populate: {
                path: "trainer",
                select: "fullName specialization"
            }
        })
        .sort({ createdAt: -1 });
};

// Get bookings of a specific member
const getMemberBookings = async (memberId) => {
    return await Booking.find({ member: memberId })
        .populate({
            path: "gymClass",
            populate: {
                path: "trainer",
                select: "fullName specialization"
            }
        })
        .sort({ createdAt: -1 });
};

// Shared cancellation logic for members and admins
const cancelBookingRecord = async (bookingId, memberId = null) => {
    const mongoSession = await mongoose.startSession();

    try {
        let cancelledBooking;

        await mongoSession.withTransaction(async () => {
            // Find an active booking
            const bookingQuery = {
                _id: bookingId,
                status: "Booked"
            };

            // Members can only cancel their own bookings
            if (memberId) {
                bookingQuery.member = memberId;
            }

            const booking = await Booking.findOne(bookingQuery)
                .session(mongoSession);

            if (!booking) {
                throw new Error("Active booking not found");
            }

            // Find associated class
            const gymClass = await GymClass.findById(booking.gymClass)
                .session(mongoSession);

            if (gymClass && !isClassInFuture(gymClass)) {
                throw new Error("This class can no longer be cancelled");
            }

            // Mark booking as cancelled
            cancelledBooking = await Booking.findOneAndUpdate(
                {
                    _id: bookingId,
                    status: "Booked"
                },
                {
                    $set: {
                        status: "Cancelled",
                        cancelledAt: new Date()
                    }
                },
                {
                    new: true,
                    session: mongoSession
                }
            );

            if (!cancelledBooking) {
                throw new Error("Booking cancellation failed");
            }

            // Release the reserved seat
            if (gymClass) {
                const updatedClass = await GymClass.findOneAndUpdate(
                    {
                        _id: gymClass._id,
                        bookedCount: { $gt: 0 }
                    },
                    {
                        $inc: { bookedCount: -1 }
                    },
                    {
                        new: true,
                        session: mongoSession
                    }
                );

                if (!updatedClass) {
                    throw new Error("Could not update class booking capacity");
                }
            }
        });

        return await Booking.findById(cancelledBooking._id)
            .populate("member", "name email phone")
            .populate({
                path: "gymClass",
                populate: {
                    path: "trainer",
                    select: "fullName specialization"
                }
            });
    } finally {
        await mongoSession.endSession();
    }
};

// Cancel a member's own booking
const cancelBooking = async (bookingId, memberId) => {
    return await cancelBookingRecord(bookingId, memberId);
};

// Admin can cancel any booking
const adminCancelBooking = async (bookingId) => {
    return await cancelBookingRecord(bookingId);
};

module.exports = {
    createBooking,
    getAllBookings,
    getMemberBookings,
    cancelBooking,
    adminCancelBooking
};
