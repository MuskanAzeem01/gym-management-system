
const mongoose = require("mongoose");

const {
    createBooking: createBookingService,
    getAllBookings,
    getMemberBookings,
    cancelBooking: cancelBookingService,
    adminCancelBooking
} = require("../services/bookingService");

// Handle booking-related errors consistently
const handleError = (res, error) => {
    console.error("Booking Error:", error);

    // Handle MongoDB duplicate record errors
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "This booking already exists"
        });
    }

    // Handle MongoDB validation errors
    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    // Determine appropriate HTTP status
    const message = error.message || "Internal server error";

    const statusCode = message.toLowerCase().includes("not found")
        ? 404
        : message.toLowerCase().includes("already")
            ? 409
            : 400;

    return res.status(statusCode).json({
        success: false,
        message
    });
};

// Create a class booking (Member)
const createBooking = async (req, res) => {
    try {
        // Get class ID from request body
        const { classId } = req.body;

        // Validate class ID
        if (!mongoose.isValidObjectId(classId)) {
            return res.status(400).json({
                success: false,
                message: "Valid class ID is required"
            });
        }

        // Create booking for logged-in member
        const booking = await createBookingService(req.user._id, classId);

        return res.status(201).json({
            success: true,
            message: "Class booked successfully",
            data: booking
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get all bookings (Admin)
const getBookings = async (req, res) => {
    try {
        // Retrieve all bookings with member and class details
        const bookings = await getAllBookings();

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        console.error("Get Bookings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve bookings"
        });
    }
};

// Get bookings of logged-in member
const getMyBookings = async (req, res) => {
    try {
        // Retrieve only the current member's bookings
        const bookings = await getMemberBookings(req.user._id);

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        console.error("Get My Bookings Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve your bookings"
        });
    }
};

// Cancel own booking (Member)
const cancelMyBooking = async (req, res) => {
    try {
        // Validate booking ID
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID"
            });
        }

        // Cancel booking belonging to logged-in member
        const booking = await cancelBookingService(
            req.params.id,
            req.user._id
        );

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Cancel any booking (Admin)
const cancelAnyBooking = async (req, res) => {
    try {
        // Validate booking ID
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID"
            });
        }

        // Admin can cancel any active booking
        const booking = await adminCancelBooking(req.params.id);

        return res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: booking
        });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createBooking,
    getBookings,
    getMyBookings,
    cancelMyBooking,
    cancelAnyBooking
};
