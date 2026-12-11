
import api from "./api";

export interface Trainer {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  experience: number;
  salary: number;
  joiningDate: string;
  status: "Active" | "Inactive";
}

export interface TrainerInput {
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  experience: number;
  salary: number;
  joiningDate?: string;
  status?: "Active" | "Inactive";
}

// Get all trainers
export const getTrainers = async () => {
  const response = await api.get("/trainers");
  return response.data;
};

// Get trainer by ID
export const getTrainerById = async (id: string) => {
  const response = await api.get(`/trainers/${id}`);
  return response.data;
};

// Create trainer
export const createTrainer = async (data: TrainerInput) => {
  const response = await api.post("/trainers", data);
  return response.data;
};

// Update trainer
export const updateTrainer = async (
  id: string,
  data: Partial<TrainerInput>
) => {
  const response = await api.put(`/trainers/${id}`, data);
  return response.data;
};

// Delete trainer
export const deleteTrainer = async (id: string) => {
  const response = await api.delete(`/trainers/${id}`);
  return response.data;
};
