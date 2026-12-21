
import axios from "axios";

// Backend API URL
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// Equipment types
export interface Equipment {
  _id: string;
  name: string;
  category: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  quantity: number;
  purchaseDate?: string | null;
  purchaseCost?: number;
  location: string;
  condition: string;
  status: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Equipment form data
export type EquipmentFormData = Omit<
  Equipment,
  "_id" | "createdAt" | "updatedAt"
>;

// Maintenance types
export interface Maintenance {
  _id: string;
  equipment: Equipment | string;
  maintenanceType: string;
  description: string;
  maintenanceDate: string;
  cost: number;
  performedBy?: string;
  nextMaintenanceDate?: string | null;
  status: string;
  notes?: string;
}

// API response
interface ApiResponse<T> {
  success: boolean;
  count?: number;
  data: T;
  message?: string;
}

// Equipment API methods
const equipmentApi = {
  // Get all equipment
  getAll: async (): Promise<Equipment[]> => {
    const response = await axios.get<ApiResponse<Equipment[]>>(
      `${API_URL}/equipment`,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Get equipment by ID
  getById: async (id: string): Promise<Equipment> => {
    const response = await axios.get<ApiResponse<Equipment>>(
      `${API_URL}/equipment/${id}`,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Create equipment
  create: async (data: EquipmentFormData): Promise<Equipment> => {
    const response = await axios.post<ApiResponse<Equipment>>(
      `${API_URL}/equipment`,
      data,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Update equipment
  update: async (
    id: string,
    data: Partial<EquipmentFormData>
  ): Promise<Equipment> => {
    const response = await axios.put<ApiResponse<Equipment>>(
      `${API_URL}/equipment/${id}`,
      data,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Delete equipment
  delete: async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/equipment/${id}`, {
      withCredentials: true,
    });
  },

  // Get all maintenance records
  getAllMaintenance: async (): Promise<Maintenance[]> => {
    const response = await axios.get<ApiResponse<Maintenance[]>>(
      `${API_URL}/equipment/maintenance`,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Get maintenance history for one equipment
  getMaintenanceHistory: async (
    equipmentId: string
  ): Promise<Maintenance[]> => {
    const response = await axios.get<ApiResponse<Maintenance[]>>(
      `${API_URL}/equipment/maintenance/equipment/${equipmentId}`,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Create maintenance record
  createMaintenance: async (
    data: Omit<Maintenance, "_id" | "equipment">
      & { equipment: string }
  ): Promise<Maintenance> => {
    const response = await axios.post<ApiResponse<Maintenance>>(
      `${API_URL}/equipment/maintenance`,
      data,
      { withCredentials: true }
    );

    return response.data.data;
  },

  // Update maintenance record
  updateMaintenance: async (
    id: string,
    data: Partial<Maintenance>
  ): Promise<Maintenance> => {
    const response = await axios.put<ApiResponse<Maintenance>>(
      `${API_URL}/equipment/maintenance/${id}`,
      data,
      { withCredentials: true }
    );

    return response.data.data;
  },
};

export default equipmentApi;
