
import { apiRequest } from "@/services/api";

export type GymClassStatus =
    | "Scheduled"
    | "Cancelled"
    | "Completed";

export interface TrainerGymClass {
    _id: string;
    name: string;
    description?: string;
    category: string;
    date: string;
    startTime: string;
    duration: number;
    capacity: number;
    bookedCount: number;
    status: GymClassStatus;
    trainer?: {
        _id: string;
        fullName: string;
        email?: string;
        specialization?: string;
    };
}

export interface TrainerClassesResponse {
    success: boolean;
    count: number;
    data: TrainerGymClass[];
}

export async function getMyTrainerClasses() {
    return apiRequest<TrainerClassesResponse>(
        "/classes/my-classes"
    );
}
