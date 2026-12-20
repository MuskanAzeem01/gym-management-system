
import api from "./api";

// Trainer details populated by backend
export interface BookingTrainer {
  _id: string;
  fullName: string;
  specialization: string;
}

// Gym class details
export interface GymClass {
  _id: string;
  name: string;
  description: string;
  trainer: BookingTrainer | string;
  category: string;
  date: string;
  startTime: string;
  duration: number;
  capacity: number;
  bookedCount: number;
  status: "Scheduled" | "Cancelled" | "Completed";
}

// Member details populated by backend
export interface BookingMember {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

// Booking record
export interface Booking {
  _id: string;
  member: BookingMember | string;
  gymClass: GymClass | string;
  bookingDate: string;
  status: "Booked" | "Cancelled";
  cancelledAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// Create booking input
export interface BookingInput {
  classId: string;
}

// Get all gym classes
export const getGymClasses = async () => {
  const response = await api.get("/classes");
  return response.data;
};

// Get one gym class
export const getGymClassById = async (id: string) => {
  const response = await api.get(`/classes/${id}`);
  return response.data;
};

// Create gym class (Admin)
export const createGymClass = async (data: Partial<GymClass>) => {
  const response = await api.post("/classes", data);
  return response.data;
};

// Update gym class (Admin)
export const updateGymClass = async (
  id: string,
  data: Partial<GymClass>
) => {
  const response = await api.put(`/classes/${id}`, data);
  return response.data;
};

// Delete gym class (Admin)
export const deleteGymClass = async (id: string) => {
  const response = await api.delete(`/classes/${id}`);
  return response.data;
};

// Create class booking (Member)
export const createBooking = async (data: BookingInput) => {
  const response = await api.post("/bookings", data);
  return response.data;
};

// Get all bookings (Admin)
export const getAllBookings = async () => {
  const response = await api.get("/bookings");
  return response.data;
};

// Get logged-in member bookings
export const getMyBookings = async () => {
  const response = await api.get("/bookings/my-bookings");
  return response.data;
};

// Cancel own booking (Member)
export const cancelMyBooking = async (id: string) => {
  const response = await api.patch(`/bookings/${id}/cancel`);
  return response.data;
};

// Cancel any booking (Admin)
export const adminCancelBooking = async (id: string) => {
  const response = await api.patch(`/bookings/${id}/admin-cancel`);
  return response.data;
};
