
const paymentService = require("../services/paymentService");

// ==========================================
// 1. CREATE PAYMENT
// ==========================================
const createPayment = async (req, res) => {
  try {
    const payment = await paymentService.createPayment(req.body);

    return res.status(201).json({
      success: true,
      message: "Payment record created successfully",
      data: payment,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 2. RECORD PAYMENT TRANSACTION
// ==========================================
const recordPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await paymentService.recordPayment(
      paymentId,
      req.body,
      req.user._id
    );

    return res.status(200).json({
      success: true,
      message: "Payment received successfully",
      data: payment,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 3. GET MEMBER PAYMENT HISTORY
// ==========================================
const getMemberPaymentHistory = async (req, res) => {
  try {
    const { memberId } = req.params;

    const payments = await paymentService.getMemberPaymentHistory(
      memberId
    );

    return res.status(200).json({
      success: true,
      message: "Payment history fetched successfully",
      data: payments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 4. GET ALL PAYMENT HISTORY
// ==========================================
const getAllPayments = async (req, res) => {
  try {
    const payments = await paymentService.getAllPayments();

    return res.status(200).json({
      success: true,
      message: "All payment records fetched successfully",
      data: payments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 5. GET PENDING DUES
// ==========================================
const getPendingDues = async (req, res) => {
  try {
    const pendingPayments = await paymentService.getPendingDues();

    return res.status(200).json({
      success: true,
      message: "Pending dues fetched successfully",
      data: pendingPayments,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 6. RECORD REFUND
// ==========================================
const recordRefund = async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await paymentService.recordRefund(
      paymentId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Refund recorded successfully",
      data: payment,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// 7. GET FINANCE OVERVIEW
// ==========================================
const getFinanceOverview = async (req, res) => {
  try {
    const overview = await paymentService.getFinanceOverview();

    return res.status(200).json({
      success: true,
      message: "Finance overview fetched successfully",
      data: overview,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// EXPORT ALL PAYMENT CONTROLLERS
// ==========================================
module.exports = {
  createPayment,
  recordPayment,
  getMemberPaymentHistory,
  getAllPayments,
  getPendingDues,
  recordRefund,
  getFinanceOverview,
};
