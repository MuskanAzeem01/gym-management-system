
const express = require("express");

const {
  createPayment,
  recordPayment,
  getMemberPaymentHistory,
  getAllPayments,
  getPendingDues,
  recordRefund,
  getFinanceOverview,
} = require("../controllers/paymentController");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all payment routes
router.use(protect);

// Only admin can manage payments
router.use(authorize("admin"));

// Create payment record
router.post("/", createPayment);

// Get all payment records
router.get("/", getAllPayments);

// Get payment history of a specific member
router.get("/member/:memberId", getMemberPaymentHistory);

// Get all pending dues
router.get("/pending-dues", getPendingDues);

// Get finance overview
router.get("/finance-overview", getFinanceOverview);

// Record an individual payment transaction
router.post("/:paymentId/transactions", recordPayment);

// Record refund
router.post("/:paymentId/refunds", recordRefund);

module.exports = router;
