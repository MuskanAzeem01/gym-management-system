import api from "./api";

export interface Member {
    _id: string;
    name: string;
    email: string;
    phone?: string;
    isActive?: boolean;
}

export const getAllMembers = async () => {
    const response = await api.get("/members");
    return response.data;
};