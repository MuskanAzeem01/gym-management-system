
"use client";

import { useState, type FormEvent } from "react";
import type { Trainer } from "@/lib/trainerApi";
import { FiX, FiSave, FiUserPlus } from "react-icons/fi";

export interface TrainerFormData {
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  experience: string;
  salary: string;
  joiningDate: string;
  status: "Active" | "Inactive";
  availableDays: string[];
  workingHours: {
    startTime: string;
    endTime: string;
  };
  availabilityStatus: "Available" | "Unavailable";
}

interface TrainerFormModalProps {
  mode: "add" | "edit";
  initialData?: Trainer | null;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (data: TrainerFormData) => void;
}

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default function TrainerFormModal({
  mode,
  initialData,
  saving,
  error,
  onClose,
  onSubmit,
}: TrainerFormModalProps) {
  const [formData, setFormData] = useState<TrainerFormData>({
    fullName: initialData?.fullName || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    specialization: initialData?.specialization || "",
    experience: initialData ? String(initialData.experience) : "",
    salary: initialData ? String(initialData.salary) : "",
    joiningDate: initialData?.joiningDate
      ? initialData.joiningDate.split("T")[0]
      : "",
    status: initialData?.status || "Active",
    availableDays: initialData?.availableDays || [],
    workingHours: {
      startTime: initialData?.workingHours?.startTime || "09:00",
      endTime: initialData?.workingHours?.endTime || "17:00",
    },
    availabilityStatus: initialData?.availabilityStatus || "Available",
  });

  // Normal input fields update karne ke liye
  const handleChange = (field: keyof TrainerFormData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Working hours update karne ke liye
  const handleTimeChange = (
    field: "startTime" | "endTime",
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        [field]: value,
      },
    }));
  };

  // Available days checkbox handle karne ke liye
  const handleDayChange = (day: string) => {
    setFormData((prev) => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter((item) => item !== day)
        : [...prev.availableDays, day],
    }));
  };

  // Form submit
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-4 py-3 text-sm text-text outline-none transition focus:border-primary";

  const labelClass = "mb-2 block text-sm font-medium text-text";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border p-5">
          <div>
            <h2 className="text-xl font-semibold text-text">
              {mode === "add" ? "Add New Trainer" : "Edit Trainer"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {mode === "add"
                ? "Enter trainer details below."
                : "Update trainer information."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-text"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto p-5"
        >
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Personal Information */}
          <div>
            <h3 className="mb-4 font-semibold text-text">
              Personal Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Full Name *</label>
                <input
                  required
                  className={inputClass}
                  value={formData.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  placeholder="Enter full name"
                />
              </div>

              <div>
                <label className={labelClass}>Email *</label>
                <input
                  required
                  type="email"
                  className={inputClass}
                  value={formData.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="trainer@example.com"
                />
              </div>

              <div>
                <label className={labelClass}>Phone *</label>
                <input
                  required
                  type="tel"
                  className={inputClass}
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  placeholder="Enter phone number"
                />
              </div>

              <div>
                <label className={labelClass}>Specialization *</label>
                <input
                  required
                  className={inputClass}
                  value={formData.specialization}
                  onChange={(e) =>
                    handleChange("specialization", e.target.value)
                  }
                  placeholder="e.g. Strength Training"
                />
              </div>

              <div>
                <label className={labelClass}>Experience (Years)</label>
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={formData.experience}
                  onChange={(e) => handleChange("experience", e.target.value)}
                  placeholder="e.g. 3"
                />
              </div>

              <div>
                <label className={labelClass}>Monthly Salary</label>
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  value={formData.salary}
                  onChange={(e) => handleChange("salary", e.target.value)}
                  placeholder="Enter salary"
                />
              </div>

              <div>
                <label className={labelClass}>Joining Date</label>
                <input
                  type="date"
                  className={inputClass}
                  value={formData.joiningDate}
                  onChange={(e) => handleChange("joiningDate", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClass}>Trainer Status</label>
                <select
                  className={inputClass}
                  value={formData.status}
                  onChange={(e) =>
                    handleChange("status", e.target.value)
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* Availability */}
          <div className="border-t border-border pt-5">
            <h3 className="mb-4 font-semibold text-text">
              Trainer Availability
            </h3>

            <label className={labelClass}>Available Days</label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {days.map((day) => (
                <label
                  key={day}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background p-3 text-sm text-text"
                >
                  <input
                    type="checkbox"
                    checked={formData.availableDays.includes(day)}
                    onChange={() => handleDayChange(day)}
                    className="accent-primary"
                  />
                  {day}
                </label>
              ))}
            </div>

            {/* Working Hours */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Start Time</label>
                <input
                  type="time"
                  className={inputClass}
                  value={formData.workingHours.startTime}
                  onChange={(e) =>
                    handleTimeChange("startTime", e.target.value)
                  }
                />
              </div>

              <div>
                <label className={labelClass}>End Time</label>
                <input
                  type="time"
                  className={inputClass}
                  value={formData.workingHours.endTime}
                  onChange={(e) =>
                    handleTimeChange("endTime", e.target.value)
                  }
                />
              </div>
            </div>

            {/* Availability Status */}
            <div className="mt-4">
              <label className={labelClass}>Availability Status</label>
              <select
                className={inputClass}
                value={formData.availabilityStatus}
                onChange={(e) =>
                  handleChange("availabilityStatus", e.target.value)
                }
              >
                <option value="Available">Available</option>
                <option value="Unavailable">Unavailable</option>
              </select>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse justify-end gap-3 border-t border-border pt-5 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-border px-5 py-3 text-sm font-medium text-text transition hover:bg-background disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mode === "add" ? <FiUserPlus /> : <FiSave />}
              {saving
                ? "Saving..."
                : mode === "add"
                  ? "Add Trainer"
                  : "Update Trainer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
