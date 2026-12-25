
import api from "./api";

// Payment record create karne ke liye data
export interface CreatePaymentData {
  member: string;
  membership: string;
  totalAmount: number;
  discount?: number;
}

// Individual transaction data
export interface PaymentTransactionData {
  amount: number;
  paymentMethod: "Cash" | "Card" | "Bank Transfer";
  transactionId?: string;
  notes?: string;
}

// Refund data
export interface RefundData {
  amount: number;
  reason?: string;
}

// Finance overview
export const getFinanceOverview = async () => {
  const response = await api.get("/payments/finance-overview");
  return response.data;
};

// Get all pending dues
export const getPendingDues = async () => {
  const response = await api.get("/payments/pending-dues");
  return response.data;
};

// Get payment history of a specific member
export const getMemberPaymentHistory = async (memberId: string) => {
  const response = await api.get(`/payments/member/${memberId}`);
  return response.data;
};

// Create a payment record
export const createPayment = async (paymentData: CreatePaymentData) => {
  const response = await api.post("/payments", paymentData);
  return response.data;
};

// Record an installment/payment transaction
export const recordPayment = async (
  paymentId: string,
  transactionData: PaymentTransactionData
) => {
  const response = await api.post(
    `/payments/${paymentId}/transactions`,
    transactionData
  );

  return response.data;
};

// Record a refund
export const recordRefund = async (
  paymentId: string,
  refundData: RefundData
) => {
  const response = await api.post(
    `/payments/${paymentId}/refunds`,
    refundData
  );

  return response.data;
};
// Get all payment records
export const getAllPayments = async () => {
  const response = await api.get("/payments");
  return response.data;
};