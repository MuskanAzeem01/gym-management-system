
const mongoose = require("mongoose");
const Payment = require("../models/payment");
const Membership = require("../models/membership");
const MembershipUpgrade = require("../models/membershipUpgrade");
const MembershipRenewal = require("../models/membershipRenewal");
const MembershipPlan = require("../models/membershipPlan");

// ==========================================
// HELPERS
// ==========================================

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const calculatePaymentTotals = (payment) => {
  const totalReceived = roundMoney(
    payment.transactions.reduce(
      (sum, transaction) => sum + Number(transaction.amount),
      0
    )
  );

  const totalRefunded = roundMoney(
    payment.refunds.reduce(
      (sum, refund) => sum + Number(refund.amount),
      0
    )
  );

  const netReceived = roundMoney(totalReceived - totalRefunded);

  const remainingDues = roundMoney(
    Math.max(0, Number(payment.finalAmount) - netReceived)
  );

  let status = "Pending";

  if (totalReceived > 0 && totalRefunded >= totalReceived) {
    status = "Refunded";
  } else if (remainingDues <= 0 && totalReceived > 0) {
    status = "Paid";
  } else if (netReceived > 0) {
    status = "Partially Paid";
  }

  return {
    totalReceived,
    totalRefunded,
    remainingDues,
    status,
  };
};

const paymentPopulate = [
  { path: "member", select: "name email" },
  {
    path: "membership",
    populate: {
      path: "plan",
      select: "name price durationDays",
    },
  },
  {
    path: "upgradeRequest",
    populate: [
      { path: "oldPlan", select: "name price durationDays" },
      { path: "newPlan", select: "name price durationDays" },
    ],
  },
  {
    path: "renewalRequest",
    populate: {
      path: "plan",
      select: "name price durationDays",
    },
  },
];

// ==========================================
// 1. CREATE NORMAL MEMBERSHIP PAYMENT
// ==========================================

const createPayment = async (paymentData) => {
  const { member, membership, totalAmount, discount = 0 } = paymentData;

  if (
    !mongoose.Types.ObjectId.isValid(member) ||
    !mongoose.Types.ObjectId.isValid(membership)
  ) {
    throw new Error("Invalid member or membership ID");
  }

  const normalizedTotal = roundMoney(totalAmount);
  const normalizedDiscount = roundMoney(discount);

  if (!Number.isFinite(normalizedTotal) || normalizedTotal <= 0) {
    throw new Error("Total amount must be greater than zero");
  }

  if (!Number.isFinite(normalizedDiscount) || normalizedDiscount < 0) {
    throw new Error("Discount cannot be negative");
  }

  if (normalizedDiscount >= normalizedTotal) {
    throw new Error("Discount must be less than total amount");
  }

  const membershipRecord = await Membership.findById(membership);

  if (!membershipRecord) {
    throw new Error("Membership not found");
  }

  if (membershipRecord.member.toString() !== member.toString()) {
    throw new Error("This membership does not belong to this member");
  }

  const existingPayment = await Payment.findOne({
    membership,
    $or: [
      { paymentType: "Membership" },
      { paymentType: { $exists: false } },
    ],
  });

  if (existingPayment) {
    throw new Error("Payment record already exists for this membership");
  }

  const payment = await Payment.create({
    member,
    membership,
    paymentType: "Membership",
    totalAmount: normalizedTotal,
    discount: normalizedDiscount,
    finalAmount: roundMoney(normalizedTotal - normalizedDiscount),
    status: "Pending",
    transactions: [],
    refunds: [],
  });

  return payment;
};

// ==========================================
// 2. RECORD INDIVIDUAL PAYMENT
// ==========================================

const recordPayment = async (paymentId, transactionData, verifiedBy) => {
  const {
    amount,
    paymentMethod,
    transactionId = "",
    notes = "",
  } = transactionData;

  if (!verifiedBy || !mongoose.Types.ObjectId.isValid(verifiedBy)) {
    throw new Error("Valid admin verification ID is required");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }

  const normalizedAmount = roundMoney(amount);

  const allowedMethods = ["Cash", "Card", "Bank Transfer"];

  if (!allowedMethods.includes(paymentMethod)) {
    throw new Error("Invalid payment method");
  }

  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new Error("Invalid payment ID");
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const payment = await Payment.findById(paymentId).session(session);

      if (!payment) {
        throw new Error("Payment record not found");
      }

      if (payment.status === "Refunded") {
        throw new Error("This payment has already been fully refunded");
      }

      const totals = calculatePaymentTotals(payment);

      if (totals.remainingDues <= 0) {
        throw new Error("This payment is already fully paid");
      }

      if (normalizedAmount > totals.remainingDues) {
        throw new Error(
          `Payment exceeds remaining dues of ${totals.remainingDues.toFixed(2)}`
        );
      }

      payment.transactions.push({
        amount: normalizedAmount,
        paymentMethod,
        transactionId,
        notes,
      });

      const updatedTotals = calculatePaymentTotals({
        ...payment.toObject(),
        transactions: payment.transactions,
      });

      payment.status = updatedTotals.status;

      // ======================================
      // ACTIVATE MEMBERSHIP AFTER FULL PAYMENT
      // ======================================

      const isNormalMembershipPayment =
        payment.paymentType === "Membership" &&
        !payment.upgradeRequest &&
        !payment.renewalRequest;

      if (
        isNormalMembershipPayment &&
        updatedTotals.status === "Paid"
      ) {
        const membership = await Membership.findById(
          payment.membership
        ).session(session);

        if (!membership) {
          throw new Error("Membership not found for this payment.");
        }

        if (
          membership.member.toString() !== payment.member.toString()
        ) {
          throw new Error(
            "Payment member does not match membership owner."
          );
        }

        if (membership.status !== "Pending") {
          throw new Error(
            "This membership is not awaiting payment activation."
          );
        }

        const plan = await MembershipPlan.findById(
          membership.plan
        ).session(session);

        if (!plan || plan.status !== "Active") {
          throw new Error("Membership plan is no longer active.");
        }

        if (
          !Number.isFinite(Number(plan.price)) ||
          !Number.isInteger(Number(plan.durationDays)) ||
          Number(plan.durationDays) < 1
        ) {
          throw new Error("Membership plan details are invalid.");
        }

        if (
          roundMoney(payment.totalAmount) !== roundMoney(plan.price) ||
          roundMoney(payment.discount) !== 0 ||
          roundMoney(payment.finalAmount) !== roundMoney(plan.price)
        ) {
          throw new Error(
            "Membership payment amount does not match the plan price."
          );
        }

        // Membership starts only after full payment.
        const now = new Date();
        const endDate = new Date(now);

        endDate.setDate(
          endDate.getDate() + Number(plan.durationDays)
        );

        membership.startDate = now;
        membership.endDate = endDate;
        membership.status = "Active";

        // Reset expiry tracking for the new membership period.
        membership.expiryReminderEmailSent = false;
        membership.expiryReminderNotificationSent = false;
        membership.expiryEmailSent = false;
        membership.expiryNotificationSent = false;
        membership.expiryNotificationSentAt = null;

        await membership.save({ session });
      }

      // ======================================
      // APPLY UPGRADE ONLY AFTER FULL PAYMENT
      // ======================================

      const isUpgradePayment =
        payment.paymentType === "Upgrade" ||
        Boolean(payment.upgradeRequest);

      if (isUpgradePayment && updatedTotals.status === "Paid") {
        if (!payment.upgradeRequest) {
          throw new Error("Upgrade payment reference is missing.");
        }

        const upgrade = await MembershipUpgrade.findById(
          payment.upgradeRequest
        ).session(session);

        if (!upgrade) {
          throw new Error("Upgrade request not found");
        }

        if (upgrade.status !== "Pending") {
          throw new Error("This upgrade request is no longer pending");
        }

        if (
          !upgrade.payment ||
          upgrade.payment.toString() !== payment._id.toString()
        ) {
          throw new Error("Upgrade payment does not match the request");
        }

        const membership = await Membership.findById(
          upgrade.membership
        ).session(session);

        if (!membership) {
          throw new Error("Membership not found");
        }

        if (membership.member.toString() !== upgrade.member.toString()) {
          throw new Error("Membership owner does not match upgrade request");
        }

        if (membership.status !== "Active") {
          throw new Error("Membership is not active");
        }

        if (membership.plan.toString() !== upgrade.oldPlan.toString()) {
          throw new Error("Membership plan has changed since the request");
        }

        const currentEndDate = new Date(membership.endDate).getTime();
        const originalEndDate = new Date(upgrade.originalEndDate).getTime();

        if (
          currentEndDate !== originalEndDate ||
          currentEndDate <= Date.now()
        ) {
          throw new Error("Membership expiry has changed or already passed");
        }

        const newPlan = await MembershipPlan.findById(
          upgrade.newPlan
        ).session(session);

        if (!newPlan || newPlan.status !== "Active") {
          throw new Error("Selected upgrade plan is no longer active");
        }

        // Change plan only. Keep original expiry date unchanged.
        membership.plan = upgrade.newPlan;

        membership.upgradeHistory.push({
          oldPlan: upgrade.oldPlan,
          newPlan: upgrade.newPlan,
          upgradeRequest: upgrade._id,
          amountPaid: payment.finalAmount,
          upgradedAt: new Date(),
          verifiedBy,
        });

        await membership.save({ session });

        upgrade.status = "Paid";
        upgrade.verifiedBy = verifiedBy;
        upgrade.verifiedAt = new Date();
        upgrade.appliedAt = new Date();

        await upgrade.save({ session });
      }

      // ======================================
      // APPLY RENEWAL ONLY AFTER FULL PAYMENT
      // ======================================

      const isRenewalPayment =
        payment.paymentType === "Renewal" ||
        Boolean(payment.renewalRequest);

      if (isRenewalPayment && updatedTotals.status === "Paid") {
        if (isUpgradePayment) {
          throw new Error("Payment cannot be both an upgrade and renewal");
        }

        if (!payment.renewalRequest) {
          throw new Error("Renewal payment reference is missing.");
        }

        const renewal = await MembershipRenewal.findById(
          payment.renewalRequest
        ).session(session);

        if (!renewal) {
          throw new Error("Renewal request not found");
        }

        if (renewal.status !== "Pending") {
          throw new Error("This renewal request is no longer pending");
        }

        if (
          !renewal.payment ||
          renewal.payment.toString() !== payment._id.toString()
        ) {
          throw new Error("Renewal payment does not match the request");
        }

        if (
          renewal.member.toString() !== payment.member.toString() ||
          renewal.membership.toString() !== payment.membership.toString()
        ) {
          throw new Error("Renewal payment details do not match the request");
        }

        const membership = await Membership.findById(
          renewal.membership
        ).session(session);

        if (!membership) {
          throw new Error("Membership not found");
        }

        if (membership.member.toString() !== renewal.member.toString()) {
          throw new Error("Membership owner does not match renewal request");
        }

        if (membership.status === "Cancelled") {
          throw new Error("Cancelled membership cannot be renewed");
        }

        if (membership.plan.toString() !== renewal.plan.toString()) {
          throw new Error("Membership plan has changed since renewal request");
        }

        const currentEndDate = new Date(membership.endDate).getTime();
        const originalEndDate = new Date(renewal.originalEndDate).getTime();

        if (currentEndDate !== originalEndDate) {
          throw new Error("Membership expiry has changed since renewal request");
        }

        const plan = await MembershipPlan.findById(
          renewal.plan
        ).session(session);

        if (!plan || plan.status !== "Active") {
          throw new Error("Membership plan is no longer active");
        }

        if (
          !Number.isInteger(renewal.durationDays) ||
          renewal.durationDays < 1
        ) {
          throw new Error("Invalid renewal duration");
        }
        // Extend from current expiry, or today if already expired.
        const now = new Date();
        const previousEndDate = new Date(membership.endDate);

        const newEndDate = new Date(
          previousEndDate > now ? previousEndDate : now
        );

        newEndDate.setDate(
          newEndDate.getDate() + renewal.durationDays
        );

        membership.renewalHistory.push({
          renewedAt: now,
          previousEndDate: membership.endDate,
          newEndDate,
        });

        // Preserve original membership start date.
        // Only update the end date during renewal.
        membership.endDate = newEndDate;
        membership.status = "Active";
        // Reset expiry notification flags.
        membership.expiryReminderEmailSent = false;
        membership.expiryReminderNotificationSent = false;
        membership.expiryEmailSent = false;
        membership.expiryNotificationSent = false;
        membership.expiryNotificationSentAt = null;

        await membership.save({ session });

        renewal.status = "Paid";
        renewal.verifiedBy = verifiedBy;
        renewal.verifiedAt = now;
        renewal.appliedAt = now;

        await renewal.save({ session });
      }

      await payment.save({ session });
    });

    const updatedPayment = await Payment.findById(paymentId)
      .populate(paymentPopulate);

    return updatedPayment;
  } finally {
    await session.endSession();
  }
};

// ==========================================
// 3. GET MEMBER PAYMENT HISTORY
// ==========================================

const getMemberPaymentHistory = async (memberId) => {
  const payments = await Payment.find({ member: memberId })
    .populate(paymentPopulate)
    .sort({ createdAt: -1 });

  return payments.map((payment) => ({
    ...payment.toObject(),
    ...calculatePaymentTotals(payment),
  }));
};

// ==========================================
// 4. GET ALL PAYMENT HISTORY
// ==========================================

const getAllPayments = async () => {
  const payments = await Payment.find()
    .populate(paymentPopulate)
    .sort({ createdAt: -1 });

  return payments.map((payment) => ({
    ...payment.toObject(),
    ...calculatePaymentTotals(payment),
  }));
};

// ==========================================
// 5. GET PENDING DUES
// ==========================================

const getPendingDues = async () => {
  const payments = await Payment.find()
    .populate(paymentPopulate)
    .sort({ createdAt: -1 });

  return payments
    .map((payment) => ({
      ...payment.toObject(),
      ...calculatePaymentTotals(payment),
    }))
    .filter((payment) => payment.remainingDues > 0);
};

// ==========================================
// 6. RECORD REFUND
// ==========================================

const recordRefund = async (paymentId, refundData) => {
  const { amount, reason = "" } = refundData;

  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new Error("Invalid payment ID");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Refund amount must be greater than zero");
  }

  const normalizedAmount = roundMoney(amount);

  const session = await mongoose.startSession();

  try {
    let updatedPayment;

    await session.withTransaction(async () => {
      const payment = await Payment.findById(paymentId).session(session);

      if (!payment) {
        throw new Error("Payment record not found");
      }

      if (payment.status === "Refunded") {
        throw new Error("This payment has already been fully refunded");
      }

      // Block refunds for applied upgrades.
      if (
        (payment.paymentType === "Upgrade" || payment.upgradeRequest) &&
        payment.upgradeRequest
      ) {
        const upgrade = await MembershipUpgrade.findById(
          payment.upgradeRequest
        ).session(session);

        if (upgrade && upgrade.status === "Paid") {
          throw new Error(
            "An applied upgrade cannot be refunded through the normal refund process"
          );
        }
      }

      // Block refunds for applied renewals.
      if (
        (payment.paymentType === "Renewal" || payment.renewalRequest) &&
        payment.renewalRequest
      ) {
        const renewal = await MembershipRenewal.findById(
          payment.renewalRequest
        ).session(session);

        if (renewal && renewal.status === "Paid") {
          throw new Error(
            "An applied renewal cannot be refunded through the normal refund process"
          );
        }
      }

      // Block ordinary refunds for an activated new membership.
      if (
        payment.paymentType === "Membership" &&
        !payment.upgradeRequest &&
        !payment.renewalRequest
      ) {
        const membership = await Membership.findById(
          payment.membership
        ).session(session);

        if (membership && membership.status === "Active") {
          throw new Error(
            "An activated membership cannot be refunded through the normal refund process."
          );
        }
      }

      const totals = calculatePaymentTotals(payment);

      const refundableAmount = roundMoney(
        totals.totalReceived - totals.totalRefunded
      );

      if (normalizedAmount > refundableAmount) {
        throw new Error("Refund exceeds the refundable amount");
      }

      payment.refunds.push({
        amount: normalizedAmount,
        reason,
        refundedAt: new Date(),
      });

      payment.status = calculatePaymentTotals({
        ...payment.toObject(),
        refunds: payment.refunds,
      }).status;

      await payment.save({ session });
      updatedPayment = payment;
    });

    return updatedPayment;
  } finally {
    await session.endSession();
  }
};

// ==========================================
// 7. GET FINANCE OVERVIEW
// ==========================================

const getFinanceOverview = async () => {
  const payments = await Payment.find();

  let totalRevenue = 0;
  let totalRefunds = 0;
  let totalPendingDues = 0;

  payments.forEach((payment) => {
    const totals = calculatePaymentTotals(payment);

    totalRevenue += totals.totalReceived;
    totalRefunds += totals.totalRefunded;
    totalPendingDues += totals.remainingDues;
  });

  totalRevenue = roundMoney(totalRevenue);
  totalRefunds = roundMoney(totalRefunds);
  totalPendingDues = roundMoney(totalPendingDues);

  return {
    totalRevenue,
    totalRefunds,
    netRevenue: roundMoney(totalRevenue - totalRefunds),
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
  getAllPayments,
  getPendingDues,
  recordRefund,
  getFinanceOverview,
};
