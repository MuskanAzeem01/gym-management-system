
const express = require("express");
const router = express.Router();

const {
    createBooking,
    getBookings,
    getMyBookings,
    cancelMyBooking,
    cancelAnyBooking
} = require("../controllers/bookingController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Member: Create a class booking
router.post("/", protect, authorize("member"), createBooking);

// Admin: View all bookings
router.get("/", protect, authorize("admin"), getBookings);

// Member: View own bookings
router.get("/my-bookings", protect, authorize("member"), getMyBookings);

// Member: Cancel own booking
router.patch("/:id/cancel", protect, authorize("member"), cancelMyBooking);

// Admin: Cancel any booking
router.patch("/:id/admin-cancel", protect, authorize("admin"), cancelAnyBooking);

module.exports = router;
