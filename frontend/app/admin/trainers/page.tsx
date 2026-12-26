
"use client";

import Link from "next/link";
import { FiEye, FiEdit2, FiUserX, FiPlus, FiSearch, FiX } from "react-icons/fi";

import {
  FormEvent,
  ChangeEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  AdminTrainer,
  CreateTrainerPayload,
  UpdateTrainerPayload,
  createTrainer,
  getAllTrainers,
  setTrainerApproval,
  verifyTrainerEmailByAdmin,
  updateTrainer,
  deactivateTrainer,
} from "@/services/adminService";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

type TrainerFormState = {
  name: string;
  email: string;
  phone: string;
  password: string;
  specialization: string;
  experience: string;
  salary: string;
  joiningDate: string;
  availableDays: string[];
  startTime: string;
  endTime: string;
  availabilityStatus: "Available" | "Unavailable";
  status: "Active" | "Inactive";
};

const initialFormData: TrainerFormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  specialization: "",
  experience: "",
  salary: "",
  joiningDate: "",
  availableDays: [],
  startTime: "09:00",
  endTime: "17:00",
  availabilityStatus: "Available",
  status: "Active",
};

function formatDateForInput(value?: string | Date | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<AdminTrainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  // Create form
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [formData, setFormData] = useState<TrainerFormState>(initialFormData);

  // OTP verification
  const [otpValues, setOtpValues] = useState<Record<string, string>>({});
  const [verifyingTrainerId, setVerifyingTrainerId] = useState("");
  const [otpOpenTrainerId, setOtpOpenTrainerId] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState("");
  // Admin approval
const [approvingTrainerId, setApprovingTrainerId] = useState("");
const [approvalError, setApprovalError] = useState("");
const [approvalSuccess, setApprovalSuccess] = useState("");

  // Edit trainer
  const [editingTrainer, setEditingTrainer] = useState<AdminTrainer | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState("");
  const [, setEditSuccess] = useState("");
  const [editForm, setEditForm] = useState<TrainerFormState>(initialFormData);

  // Deactivate
  const [deactivatingTrainerId, setDeactivatingTrainerId] = useState("");

  const loadTrainers = useCallback(async () => {
    setLoadError("");

    try {
      const response = await getAllTrainers();
      setTrainers(response.trainers || []);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load trainers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTrainers();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadTrainers]);

  function handleCreateChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleEditChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setEditForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function toggleCreateDay(day: string) {
    setFormData((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day],
    }));
  }

  function toggleEditDay(day: string) {
    setEditForm((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day],
    }));
  }

  async function handleCreateTrainer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();
    const password = formData.password;
    const specialization = formData.specialization.trim();
    const experience = Number(formData.experience);
    const salary = Number(formData.salary);

    if (
      !name ||
      !email ||
      !phone ||
      !password ||
      !specialization ||
      formData.experience === "" ||
      formData.salary === ""
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }

    if (name.length > 80) {
      setFormError("Name cannot exceed 80 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError("Please enter a valid email address.");
      return;
    }

    if (email.length > 254 || phone.length > 20) {
      setFormError("Email or phone number is too long.");
      return;
    }

    if (password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setFormError("Password is too long.");
      return;
    }

    if (
      !Number.isFinite(experience) ||
      experience < 0 ||
      !Number.isFinite(salary) ||
      salary < 0
    ) {
      setFormError("Experience and salary must be valid non-negative numbers.");
      return;
    }

    if (formData.startTime >= formData.endTime) {
      setFormError("Working hours end time must be after start time.");
      return;
    }

    const payload: CreateTrainerPayload = {
      name,
      email,
      phone,
      password,
      specialization,
      experience,
      salary,
      joiningDate: formData.joiningDate || undefined,
      availableDays: formData.availableDays,
      workingHours: {
        startTime: formData.startTime,
        endTime: formData.endTime,
      },
      availabilityStatus: formData.availabilityStatus,
      status: formData.status,
    };

    setSubmitting(true);

    try {
      const response = await createTrainer(payload);

      setSuccessMessage(
        response.message || "Trainer created successfully."
      );

      setFormData(initialFormData);
      setShowForm(false);

      await loadTrainers();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unable to create trainer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyTrainer(userId: string) {
    setVerificationError("");
    setVerificationSuccess("");

    const otp = otpValues[userId]?.trim() || "";

    if (!/^\d{6}$/.test(otp)) {
      setVerificationError("Please enter a valid 6-digit OTP.");
      return;
    }

    setVerifyingTrainerId(userId);

    try {
      const response = await verifyTrainerEmailByAdmin(userId, otp);

      setOtpValues((current) => ({
        ...current,
        [userId]: "",
      }));
      setOtpOpenTrainerId("");

      setVerificationSuccess(response.message);
      await loadTrainers();
    } catch (error) {
      setVerificationError(
        error instanceof Error
          ? error.message
          : "Unable to verify trainer email."
      );
    } finally {
      setVerifyingTrainerId("");
    }
  }
async function handleApproveTrainer(trainer: AdminTrainer) {
  setApprovalError("");
  setApprovalSuccess("");

  // Approval API requires the trainer's User ID.
  const userId = trainer.userId;

  if (!userId || !trainer.accountExists || !trainer.profileExists) {
    setApprovalError("Trainer account or profile is not properly linked.");
    return;
  }

  if (!trainer.isEmailVerified) {
    setApprovalError("Please verify trainer email before approval.");
    return;
  }

  if (!trainer.isActive || trainer.status !== "Active") {
    setApprovalError("Only active trainers can be approved.");
    return;
  }

  setApprovingTrainerId(userId);

  try {
    const response = await setTrainerApproval(userId, true);

    setApprovalSuccess(
      response.message || "Trainer approved successfully."
    );

    await loadTrainers();
  } catch (error) {
    setApprovalError(
      error instanceof Error
        ? error.message
        : "Unable to approve trainer."
    );
  } finally {
    setApprovingTrainerId("");
  }
}
  function openEditForm(trainer: AdminTrainer) {
    setEditingTrainer(trainer);
    setEditError("");
    setEditSuccess("");

    setEditForm({
      ...initialFormData,
      name: trainer.fullName || trainer.name || "",
      phone: trainer.phone || "",
      specialization: trainer.specialization || "",
      experience:
        trainer.experience !== null && trainer.experience !== undefined
          ? String(trainer.experience)
          : "",
      salary:
        trainer.salary !== null && trainer.salary !== undefined
          ? String(trainer.salary)
          : "",
      joiningDate: formatDateForInput(trainer.joiningDate),
      availableDays: trainer.availableDays || [],
      startTime: trainer.workingHours?.startTime || "09:00",
      endTime: trainer.workingHours?.endTime || "17:00",
      availabilityStatus:
        trainer.availabilityStatus || "Unavailable",
      status: trainer.status || (trainer.isActive ? "Active" : "Inactive"),
    });

    setShowForm(false);
  }

  async function handleUpdateTrainer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingTrainer) return;

    setEditError("");
    setEditSuccess("");

    const trainerId =
      editingTrainer.userId ||
      editingTrainer.profileId ||
      editingTrainer._id;

    if (!trainerId) {
      setEditError("Trainer ID is missing.");
      return;
    }

    const experience = Number(editForm.experience);
    const salary = Number(editForm.salary);

    if (
      !editForm.name.trim() ||
      !editForm.phone.trim() ||
      !editForm.specialization.trim() ||
      editForm.experience === "" ||
      editForm.salary === ""
    ) {
      setEditError("Please fill in all required profile fields.");
      return;
    }

    if (
      !Number.isFinite(experience) ||
      experience < 0 ||
      !Number.isFinite(salary) ||
      salary < 0
    ) {
      setEditError("Experience and salary must be valid non-negative numbers.");
      return;
    }

    if (editForm.startTime >= editForm.endTime) {
      setEditError("Working hours end time must be after start time.");
      return;
    }

    const payload: UpdateTrainerPayload = {
      fullName: editForm.name.trim(),
      phone: editForm.phone.trim(),
      specialization: editForm.specialization.trim(),
      experience,
      salary,
      joiningDate: editForm.joiningDate || undefined,
      availableDays: editForm.availableDays,
      workingHours: {
        startTime: editForm.startTime,
        endTime: editForm.endTime,
      },
      availabilityStatus: editForm.availabilityStatus,
      status: editForm.status,
    };

    setEditSubmitting(true);

    try {
      const response = await updateTrainer(trainerId, payload);

      setEditSuccess(response.message || "Trainer updated successfully.");
      setEditingTrainer(null);

      await loadTrainers();
      setSuccessMessage("Trainer profile updated successfully.");
    } catch (error) {
      setEditError(
        error instanceof Error ? error.message : "Unable to update trainer."
      );
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDeactivateTrainer(trainer: AdminTrainer) {
    const trainerId =
      trainer.userId || trainer.profileId || trainer._id;

    if (!trainerId) {
      setLoadError("Trainer ID is missing.");
      return;
    }

    const confirmed = window.confirm(
      `Deactivate ${trainer.fullName || trainer.name}?\n\nThe trainer record and assignment history will be retained.`
    );

    if (!confirmed) return;

    setDeactivatingTrainerId(trainerId);
    setLoadError("");
    setSuccessMessage("");

    try {
      const response = await deactivateTrainer(trainerId);

      setSuccessMessage(
        response.message || "Trainer deactivated successfully."
      );

      await loadTrainers();
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to deactivate trainer."
      );
    } finally {
      setDeactivatingTrainerId("");
    }
  }

  const filteredTrainers = trainers.filter((trainer) => {
    const query = search.toLowerCase();

    return (
      (trainer.fullName || trainer.name || "")
        .toLowerCase()
        .includes(query) ||
      (trainer.specialization || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary">
            Management
          </p>

          <h1 className="mt-2 text-3xl font-bold text-foreground">
            Trainers
          </h1>

          <p className="mt-2 text-sm text-muted">
            Manage trainer accounts, profiles, availability and verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTrainer(null);
            setFormError("");
            setSuccessMessage("");
            setShowForm(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/15 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          <FiPlus size={17} />
          Add Trainer
        </button>
      </div>

      {/* SINGLE PAGE ALERT AREA */}
{(
  successMessage ||
  loadError ||
  verificationSuccess ||
  verificationError ||
  approvalSuccess ||
  approvalError
) && (
  <div
    className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm ${
      successMessage || verificationSuccess || approvalSuccess
        ? "border-success/20 bg-success/10 text-success"
        : "border-danger/20 bg-danger/10 text-danger"
    }`}
    role="alert"
  >
    <p>
      {successMessage ||
  verificationSuccess ||
  approvalSuccess ||
  approvalError ||
  loadError ||
  verificationError}
    </p>

    <button
      type="button"
      onClick={() => {
        setSuccessMessage("");
        setVerificationSuccess("");
        setLoadError("");
        setVerificationError("");
        setApprovalSuccess("");
setApprovalError("");
      }}
      aria-label="Close alert"
      title="Close"
      className="shrink-0 rounded-md p-1 transition hover:bg-black/5"
    >
      <FiX size={17} />
    </button>
  </div>
)}

      {/* CREATE TRAINER FORM */}
      {showForm && (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">
              Create Trainer Account & Profile
            </h2>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowForm(false)}
              className="text-sm text-muted hover:text-foreground"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleCreateTrainer} className="space-y-6">
            <div>
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-primary">
                Account Details
              </h3>

              <div className="grid gap-5 md:grid-cols-2">
                {[
                  { label: "Full Name", name: "name", type: "text" },
                  { label: "Email Address", name: "email", type: "email" },
                  { label: "Phone Number", name: "phone", type: "tel" },
                  { label: "Password", name: "password", type: "password" },
                ].map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={field.name}
                      className="mb-2 block text-sm font-semibold text-foreground"
                    >
                      {field.label} *
                    </label>

                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type}
                      value={
                        formData[field.name as keyof TrainerFormState] as string
                      }
                      onChange={handleCreateChange}
                      disabled={submitting}
                      required
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                      placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-border pt-6">
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-primary">
                Trainer Profile
              </h3>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Specialization *
                  </label>

                  <input
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleCreateChange}
                    required
                    disabled={submitting}
                    placeholder="e.g. Fitness Training"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Experience (Years) *
                  </label>

                  <input
                    name="experience"
                    type="number"
                    min="0"
                    step="0.5"
                    value={formData.experience}
                    onChange={handleCreateChange}
                    required
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Salary *
                  </label>

                  <input
                    name="salary"
                    type="number"
                    min="0"
                    value={formData.salary}
                    onChange={handleCreateChange}
                    required
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Joining Date
                  </label>

                  <input
                    name="joiningDate"
                    type="date"
                    value={formData.joiningDate}
                    onChange={handleCreateChange}
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Availability
                  </label>

                  <select
                    name="availabilityStatus"
                    value={formData.availabilityStatus}
                    onChange={handleCreateChange}
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option value="Available">Available</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Profile Status
                  </label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleCreateChange}
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Working Hours - Start
                  </label>

                  <input
                    name="startTime"
                    type="time"
                    value={formData.startTime}
                    onChange={handleCreateChange}
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Working Hours - End
                  </label>

                  <input
                    name="endTime"
                    type="time"
                    value={formData.endTime}
                    onChange={handleCreateChange}
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="mt-5">
                <p className="mb-3 text-sm font-semibold text-foreground">
                  Available Days
                </p>

                <div className="flex flex-wrap gap-3">
                  {DAYS.map((day) => (
                    <label
                      key={day}
                      className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground"
                    >
                      <input
                        type="checkbox"
                        checked={formData.availableDays.includes(day)}
                        onChange={() => toggleCreateDay(day)}
                        disabled={submitting}
                        className="accent-primary"
                      />
                      {day}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {formError && (
              <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Trainer"}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT TRAINER FORM */}
      {editingTrainer && (
        <div
  className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
  role="dialog"
  aria-modal="true"
  aria-labelledby="edit-trainer-title"
>
  <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-primary/30 bg-surface p-6 shadow-2xl">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2
  id="edit-trainer-title"
  className="text-xl font-bold text-foreground"
>
  Edit Trainer Profile
</h2>

              <p className="mt-1 text-sm text-muted">
                Update profile information for {editingTrainer.fullName || editingTrainer.name}.
                Email and password are not changed here.
              </p>
            </div>

            <button
              type="button"
              disabled={editSubmitting}
              onClick={() => setEditingTrainer(null)}
              className="text-sm text-muted hover:text-foreground"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleUpdateTrainer} className="space-y-6">
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Full Name *
                </label>

                <input
                  name="name"
                  value={editForm.name}
                  onChange={handleEditChange}
                  required
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Email Address
                </label>

                <input
                  value={editingTrainer.email || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-border bg-background px-4 py-3 text-sm text-muted"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Phone Number *
                </label>

                <input
                  name="phone"
                  value={editForm.phone}
                  onChange={handleEditChange}
                  required
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Specialization *
                </label>

                <input
                  name="specialization"
                  value={editForm.specialization}
                  onChange={handleEditChange}
                  required
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Experience (Years) *
                </label>

                <input
                  name="experience"
                  type="number"
                  min="0"
                  step="0.5"
                  value={editForm.experience}
                  onChange={handleEditChange}
                  required
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Salary *
                </label>

                <input
                  name="salary"
                  type="number"
                  min="0"
                  value={editForm.salary}
                  onChange={handleEditChange}
                  required
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Joining Date
                </label>

                <input
                  name="joiningDate"
                  type="date"
                  value={editForm.joiningDate}
                  onChange={handleEditChange}
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Availability
                </label>

                <select
                  name="availabilityStatus"
                  value={editForm.availabilityStatus}
                  onChange={handleEditChange}
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  <option value="Available">Available</option>
                  <option value="Unavailable">Unavailable</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Profile Status
                </label>

                <select
                  name="status"
                  value={editForm.status}
                  onChange={handleEditChange}
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Working Hours - Start
                </label>

                <input
                  name="startTime"
                  type="time"
                  value={editForm.startTime}
                  onChange={handleEditChange}
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-foreground">
                  Working Hours - End
                </label>

                <input
                  name="endTime"
                  type="time"
                  value={editForm.endTime}
                  onChange={handleEditChange}
                  disabled={editSubmitting}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-foreground">
                Available Days
              </p>

              <div className="flex flex-wrap gap-3">
                {DAYS.map((day) => (
                  <label
                    key={day}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground"
                  >
                    <input
                      type="checkbox"
                      checked={editForm.availableDays.includes(day)}
                      onChange={() => toggleEditDay(day)}
                      disabled={editSubmitting}
                      className="accent-primary"
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>

            {editError && (
              <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">
                {editError}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={editSubmitting}
                className="rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {editSubmitting ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                disabled={editSubmitting}
                onClick={() => setEditingTrainer(null)}
                className="rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
        </div>
      )}

      {/* TRAINER DIRECTORY */}
      <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-2xl shadow-black/20">
        <div className="flex flex-col justify-between gap-4 border-b border-border bg-linear-to-r from-background/90 to-surface px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Trainer Directory
            </h2>

            <p className="mt-1 text-sm text-muted">
              {filteredTrainers.length} of {trainers.length} trainers
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={16} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or specialty..."
              aria-label="Search trainers by name or specialization"
              className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-muted">
            Loading trainers...
          </p>
        ) : filteredTrainers.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No trainers found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-262.5 text-left">
              <thead>
                <tr className="border-b border-border bg-background/60 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-4">Trainer</th>
                  <th className="px-5 py-4">Specialization</th>
                  <th className="px-5 py-4">Experience</th>
                  <th className="px-5 py-4">Email Verification</th>
                  <th className="px-4 py-3">Admin Approval</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrainers.map((trainer) => {
                  const displayName = trainer.fullName || trainer.name;
                  const rowStatus =
                    trainer.status || (trainer.isActive ? "Active" : "Inactive");

                  const canEdit = Boolean(trainer.profileExists);
                  const canDeactivate = rowStatus === "Active";
                  const currentTrainerId =
                    trainer.userId ||
                    trainer.profileId ||
                    trainer._id;

                  return (
                    <tr
                      key={`${trainer.userId || "profile"}-${trainer.profileId || trainer._id}`}
                      className="border-b border-border/60 align-middle transition-colors hover:bg-background/45 last:border-0"
                    >
                      <td className="px-5 py-5">
                        <div className="flex min-w-47.5 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-sm font-bold text-primary ring-1 ring-primary/20">
                            {(displayName || "T").trim().charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">
                              {displayName}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted">
                              Trainer
                            </p>
                          </div>
                        </div>

                        {!trainer.accountExists && (
                          <p className="mt-2 text-xs text-warning">
                            Profile only — account not linked
                          </p>
                        )}

                        {trainer.accountExists && !trainer.profileExists && (
                          <p className="mt-2 text-xs text-warning">
                            Account exists — profile missing
                          </p>
                        )}


                      </td>

                      <td className="px-5 py-4 text-sm text-foreground">
                        {trainer.specialization || "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-foreground">
                        {trainer.experience ?? "—"}
                        {trainer.experience !== null &&
                        trainer.experience !== undefined
                          ? " years"
                          : ""}
                      </td>

                      {/* EMAIL VERIFICATION: button OR verified badge only */}
                      <td className="px-5 py-4 text-center">
                        {!trainer.accountExists || !trainer.userId ? (
                          <span className="text-sm text-muted">—</span>
                        ) : trainer.isEmailVerified ? (
                          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                            Verified
                          </span>
                        ) : (
                          <div className="flex max-w-47.5 flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setOtpOpenTrainerId((current) =>
                                  current === trainer.userId
                                    ? ""
                                    : (trainer.userId as string)
                                );
                                setVerificationError("");
                                setVerificationSuccess("");
                              }}
                              disabled={verifyingTrainerId === trainer.userId}
                              className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Verify Email
                            </button>

                            {otpOpenTrainerId === trainer.userId && (
                              <div
                                className="fixed inset-0 z-80 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                                role="presentation"
                                onMouseDown={(event) => {
                                  if (event.target === event.currentTarget && verifyingTrainerId !== trainer.userId) {
                                    setOtpOpenTrainerId("");
                                    setVerificationError("");
                                  }
                                }}
                              >
                                <div
                                  role="dialog"
                                  aria-modal="true"
                                  aria-labelledby="trainer-otp-title"
                                  className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl"
                                  onMouseDown={(event) => event.stopPropagation()}
                                >
                                  <div className="mb-5 flex items-start justify-between gap-4">
                                    <div>
                                      <p className="text-xs font-bold uppercase tracking-wider text-primary">Email verification</p>
                                      <h3 id="trainer-otp-title" className="mt-1 text-xl font-bold text-foreground">Verify trainer email</h3>
                                      <p className="mt-1 text-sm text-muted">Enter the 6-digit OTP to verify this trainer&apos;s email address.</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOtpOpenTrainerId("");
                                        setVerificationError("");
                                      }}
                                      disabled={verifyingTrainerId === trainer.userId}
                                      aria-label="Close OTP popup"
                                      title="Close"
                                      className="rounded-lg p-2 text-muted transition hover:bg-background hover:text-foreground disabled:opacity-40"
                                    >
                                      <FiX size={20} />
                                    </button>
                                  </div>

                                  <label htmlFor={`trainer-otp-${trainer.userId}`} className="mb-2 block text-sm font-semibold text-foreground">6-digit OTP</label>
                                  <input
                                    id={`trainer-otp-${trainer.userId}`}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    value={otpValues[trainer.userId] || ""}
                                    onChange={(event) => {
                                      const value = event.target.value.replace(/\D/g, "");
                                      setOtpValues((current) => ({
                                        ...current,
                                        [trainer.userId as string]: value,
                                      }));
                                      setVerificationError("");
                                    }}
                                    placeholder="Enter 6-digit OTP"
                                    disabled={verifyingTrainerId === trainer.userId}
                                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm tracking-[0.25em] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                                  />

                                  {verificationError && (
                                    <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-danger/20 bg-danger/10 p-3 text-xs text-danger" role="alert">
                                      <p>{verificationError}</p>
                                      <button type="button" onClick={() => setVerificationError("")} aria-label="Close OTP error" className="shrink-0"><FiX size={15} /></button>
                                    </div>
                                  )}

                                  <div className="mt-5 flex justify-end gap-3">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOtpOpenTrainerId("");
                                        setVerificationError("");
                                      }}
                                      disabled={verifyingTrainerId === trainer.userId}
                                      className="rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground transition hover:bg-background disabled:opacity-50"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleVerifyTrainer(trainer.userId as string)}
                                      disabled={verifyingTrainerId === trainer.userId}
                                      className="inline-flex min-w-30 items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {verifyingTrainerId === trainer.userId ? "Verifying..." : "Verify Email"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* ADMIN APPROVAL: read-only status; no approve/revoke actions */}
                     {/* ADMIN APPROVAL */}
<td className="px-5 py-4">
  <div className="flex flex-col items-start gap-2">
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
        trainer.isVerified
          ? "bg-success/10 text-success"
          : "bg-warning/10 text-warning"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          trainer.isVerified ? "bg-success" : "bg-warning"
        }`}
      />
      {trainer.isVerified ? "Approved" : "Pending"}
    </span>

    {!trainer.isVerified &&
      trainer.accountExists &&
      trainer.profileExists &&
      trainer.userId && (
        <button
          type="button"
          onClick={() => void handleApproveTrainer(trainer)}
          disabled={
            approvingTrainerId === trainer.userId ||
            !trainer.isEmailVerified ||
            !trainer.isActive ||
            trainer.status !== "Active"
          }
          title={
            !trainer.isEmailVerified
              ? "Verify email before approval"
              : !trainer.isActive || trainer.status !== "Active"
                ? "Trainer must be active before approval"
                : "Approve trainer"
          }
          className="inline-flex items-center justify-center whitespace-nowrap rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {approvingTrainerId === trainer.userId
            ? "Approving..."
            : "Approve"}
        </button>
      )}
  </div>
</td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            rowStatus === "Active"
                              ? "bg-success/10 text-success"
                              : "bg-danger/10 text-danger"
                          }`}
                        >
                          {rowStatus}
                        </span>
                      </td>

                      {/* ACTIONS COLUMN: fixed slots keep icon positions consistent */}
                      <td className="px-5 py-4">
                        <div className="flex min-w-33 items-center gap-2">
                          {trainer.profileExists && trainer.profileId ? (
                            <Link
                              href={`/admin/trainers/${encodeURIComponent(trainer.profileId)}`}
                              title="View Profile"
                              aria-label={`View ${displayName}'s profile`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted transition hover:-translate-y-0.5 hover:border-primary hover:bg-primary/10 hover:text-primary"
                            >
                              <FiEye size={17} />
                            </Link>
                          ) : (
                            <span className="h-9 w-9 shrink-0" aria-hidden="true" />
                          )}

                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => openEditForm(trainer)}
                              title="Edit Trainer Profile"
                              aria-label={`Edit ${displayName}'s profile`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary transition hover:-translate-y-0.5 hover:bg-primary hover:text-white"
                            >
                              <FiEdit2 size={16} />
                            </button>
                          ) : (
                            <span className="h-9 w-9 shrink-0" aria-hidden="true" />
                          )}

                          {canDeactivate ? (
                            <button
                              type="button"
                              onClick={() => void handleDeactivateTrainer(trainer)}
                              disabled={deactivatingTrainerId === currentTrainerId}
                              title="Deactivate trainer"
                              aria-label={`Deactivate ${displayName}`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-danger/30 bg-danger/10 text-danger transition hover:border-danger hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deactivatingTrainerId === currentTrainerId ? (
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                              ) : (
                                <FiUserX size={17} />
                              )}
                            </button>
                          ) : (
                            <span className="h-9 w-9 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
