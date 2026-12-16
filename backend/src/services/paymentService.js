
const Payment = require("../models/payment");
const Membership = require("../models/membership");

// ==========================================
// 1. CREATE PAYMENT RECORD
// ==========================================
const createPayment = async (paymentData) => {
  const {
    member,
    membership,
    totalAmount,
    discount = 0,
  } = paymentData;

  // Check whether membership exists
  const membershipRecord = await Membership.findById(membership);

  if (!membershipRecord) {
    throw new Error("Membership not found");
  }

  // Check whether membership belongs to this member
  if (membershipRecord.member.toString() !== member) {
    throw new Error("This membership does not belong to this member");
  }

  // Validate total amount
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    throw new Error("Total amount must be greater than zero");
  }

  // Validate discount
  if (!Number.isFinite(discount) || discount < 0) {
    throw new Error("Discount cannot be negative");
  }

  if (discount > totalAmount) {
    throw new Error("Discount cannot exceed total amount");
  }

  // Calculate final payable amount
  const finalAmount = totalAmount - discount;

  // Check whether payment record already exists
  const existingPayment = await Payment.findOne({ membership });

  if (existingPayment) {
    throw new Error("Payment record already exists for this membership");
  }

  // Create payment record
  const payment = await Payment.create({
    member,
    membership,
    totalAmount,
    discount,
    finalAmount,
    transactions: [],
    refunds: [],
  });

  return payment;
};


// ==========================================
// 2. RECORD INDIVIDUAL PAYMENT
// ==========================================
const recordPayment = async (membershipPaymentId, transactionData) => {
  const {
    amount,
    paymentMethod,
    transactionId = "",
    notes = "",
  } = transactionData;

  // Find payment record
  const payment = await Payment.findById(membershipPaymentId);

  if (!payment) {
    throw new Error("Payment record not found");
  }

  // Validate payment amount
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }

  // Validate payment method
  const allowedMethods = ["Cash", "Card", "Bank Transfer"];

  if (!allowedMethods.includes(paymentMethod)) {
    throw new Error("Invalid payment method");
  }

  // Calculate total received amount
  const totalReceived = payment.transactions.reduce(
    (sum, transaction) => sum + transaction.amount,
    0
  );

  // Calculate total refunded amount
  const totalRefunded = payment.refunds.reduce(
    (sum, refund) => sum + refund.amount,
    0
  );

  // Calculate remaining dues
  const remainingDues =
    payment.finalAmount - (totalReceived - totalRefunded);

  if (amount > remainingDues) {
    throw new Error(`Payment exceeds remaining dues of ${remainingDues}`);
  }

  // Add transaction to payment history
  payment.transactions.push({
    amount,
    paymentMethod,
    transactionId,
    notes,
  });

  // Save updated payment record
  await payment.save();

  return payment;
};


// ==========================================
// 3. GET MEMBER PAYMENT HISTORY
// ==========================================
const getMemberPaymentHistory = async (memberId) => {
  // Find all payments belonging to this member
  const payments = await Payment.find({ member: memberId })
    .populate("member", "name email")
    .populate({
      path: "membership",
      populate: {
        path: "plan",
        select: "name price durationDays",
      },
    })
    .sort({ createdAt: -1 });

  return payments;
};

// ==========================================
// 3.5 GET ALL PAYMENT HISTORY
// ==========================================
const getAllPayments = async () => {
  // Find all payment records with member and membership details
  const payments = await Payment.find()
    .populate("member", "name email")
    .populate({
      path: "membership",
      populate: {
        path: "plan",
        select: "name price durationDays",
      },
    })
    .sort({ createdAt: -1 });

  return payments.map((payment) => {
    // Calculate total received amount
    const totalReceived = payment.transactions.reduce(
      (sum, transaction) => sum + transaction.amount,
      0
    );

    // Calculate total refunded amount
    const totalRefunded = payment.refunds.reduce(
      (sum, refund) => sum + refund.amount,
      0
    );

    // Calculate remaining dues
    const remainingDues =
      payment.finalAmount - (totalReceived - totalRefunded);

    return {
      ...payment.toObject(),
      totalReceived,
      totalRefunded,
      remainingDues,
    };
  });
};


// ==========================================
// 4. GET PENDING DUES
// ==========================================
const getPendingDues = async () => {
  // Get all payment records
  const payments = await Payment.find()
    .populate("member", "name email")
    .populate("membership");

  // Calculate remaining dues
  const pendingPayments = payments
    .map((payment) => {
      const totalReceived = payment.transactions.reduce(
        (sum, transaction) => sum + transaction.amount,
        0
      );

      const totalRefunded = payment.refunds.reduce(
        (sum, refund) => sum + refund.amount,
        0
      );

      const remainingDues =
        payment.finalAmount - (totalReceived - totalRefunded);

      return {
        ...payment.toObject(),
        totalReceived,
        totalRefunded,
        remainingDues,
      };
    })
    .filter((payment) => payment.remainingDues > 0);

  return pendingPayments;
};


// ==========================================
// 5. RECORD REFUND
// ==========================================
const recordRefund = async (paymentId, refundData) => {
  const { amount, reason = "" } = refundData;

  // Find payment record
  const payment = await Payment.findById(paymentId);

  if (!payment) {
    throw new Error("Payment record not found");
  }

  // Validate refund amount
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Refund amount must be greater than zero");
  }

  // Calculate total received payments
  const totalReceived = payment.transactions.reduce(
    (sum, transaction) => sum + transaction.amount,
    0
  );

  // Calculate previous refunds
  const totalRefunded = payment.refunds.reduce(
    (sum, refund) => sum + refund.amount,
    0
  );

  // Calculate refundable amount
  const refundableAmount = totalReceived - totalRefunded;

  if (amount > refundableAmount) {
    throw new Error("Refund exceeds the refundable amount");
  }

  // Add refund record
  payment.refunds.push({
    amount,
    reason,
    refundedAt: new Date(),
  });

  // Save updated payment record
  await payment.save();

  return payment;
};


// ==========================================
// 6. GET FINANCE OVERVIEW
// ==========================================
const getFinanceOverview = async () => {
  // Get all payment records
  const payments = await Payment.find();

  let totalRevenue = 0;
  let totalRefunds = 0;
  let totalPendingDues = 0;

  payments.forEach((payment) => {
    // Calculate received amount
    const received = payment.transactions.reduce(
      (sum, transaction) => sum + transaction.amount,
      0
    );

    // Calculate refunded amount
    const refunded = payment.refunds.reduce(
      (sum, refund) => sum + refund.amount,
      0
    );

    // Calculate total revenue and refunds
    totalRevenue += received;
    totalRefunds += refunded;

    // Calculate remaining dues
    const dues = payment.finalAmount - (received - refunded);

    totalPendingDues += Math.max(0, dues);
  });

  // Return finance summary
  return {
    totalRevenue,
    totalRefunds,
    netRevenue: totalRevenue - totalRefunds,
    totalPendingDues,
    totalPaymentRecords: payments.length,
  };
};


// ==========================================
// EXPORT ALL PAYMENT SERVICES
// ==========================================
module.exports = {
  createPayment,
  recordPayment,
  getMemberPaymentHistory,
  getPendingDues,
  recordRefund,
  getFinanceOverview,
   getAllPayments,
};
