
"use client";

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
  const [verificationError, setVerificationError] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState("");

  // Edit trainer
  const [editingTrainer, setEditingTrainer] = useState<AdminTrainer | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState("");
  const [editSuccess, setEditSuccess] = useState("");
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
      (trainer.email || "").toLowerCase().includes(query) ||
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
          className="rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
        >
          + Add Trainer
        </button>
      </div>

      {successMessage && (
        <div className="rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">
          {successMessage}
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
      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Trainer Directory
            </h2>

            <p className="mt-1 text-sm text-muted">
              {trainers.length} trainer record(s)
            </p>
          </div>

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search trainers..."
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary sm:max-w-xs"
          />
        </div>

        {verificationSuccess && (
          <div className="mb-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">
            {verificationSuccess}
          </div>
        )}

        {verificationError && (
          <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">
            {verificationError}
          </div>
        )}

        {editSuccess && (
          <div className="mb-4 rounded-xl border border-success/20 bg-success/10 p-4 text-sm text-success">
            {editSuccess}
          </div>
        )}

        {loadError && (
          <div className="mb-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger">
            {loadError}
          </div>
        )}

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
            <table className="w-full min-w-[1250px] text-left">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Trainer</th>
                  <th className="px-4 py-3">Specialization</th>
                  <th className="px-4 py-3">Experience</th>
                  <th className="px-4 py-3">Salary</th>
                  <th className="px-4 py-3">Availability</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrainers.map((trainer) => {
                  const displayName = trainer.fullName || trainer.name;
                  const canVerify =
                    trainer.accountExists && !trainer.isEmailVerified;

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
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="px-4 py-4">
                        <p className="font-semibold text-foreground">
                          {displayName}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {trainer.email}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {trainer.phone || "No phone"}
                        </p>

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

                        {canVerify && trainer.userId && (
                          <div className="mt-3 space-y-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              value={otpValues[trainer.userId] || ""}
                              onChange={(event) => {
                                const value = event.target.value.replace(
                                  /\D/g,
                                  ""
                                );

                                setOtpValues((current) => ({
                                  ...current,
                                  [trainer.userId as string]: value,
                                }));

                                setVerificationError("");
                                setVerificationSuccess("");
                              }}
                              placeholder="Enter 6-digit OTP"
                              disabled={
                                verifyingTrainerId === trainer.userId
                              }
                              className="w-full max-w-[220px] rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                void handleVerifyTrainer(
                                  trainer.userId as string
                                )
                              }
                              disabled={
                                verifyingTrainerId === trainer.userId
                              }
                              className="block rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                            >
                              {verifyingTrainerId === trainer.userId
                                ? "Verifying..."
                                : "Verify Email"}
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-4 text-sm text-foreground">
                        {trainer.specialization || "—"}
                      </td>

                      <td className="px-4 py-4 text-sm text-foreground">
                        {trainer.experience ?? "—"}
                        {trainer.experience !== null &&
                        trainer.experience !== undefined
                          ? " years"
                          : ""}
                      </td>

                      <td className="px-4 py-4 text-sm text-foreground">
                        {trainer.salary !== null &&
                        trainer.salary !== undefined
                          ? trainer.salary.toLocaleString()
                          : "—"}
                      </td>

                      <td className="px-4 py-4 text-sm text-foreground">
                        {trainer.availabilityStatus || "—"}
                      </td>

                      <td className="px-4 py-4">
                        {!trainer.accountExists ? (
                          <span className="rounded-full bg-warning/10 px-3 py-1 text-xs font-semibold text-warning">
                            No Account
                          </span>
                        ) : (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              trainer.isEmailVerified
                                ? "bg-success/10 text-success"
                                : "bg-warning/10 text-warning"
                            }`}
                          >
                            {trainer.isEmailVerified ? "Verified" : "Pending"}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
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

                      <td className="px-4 py-4 text-sm text-muted">
                        {trainer.joiningDate
                          ? new Date(
                              trainer.joiningDate
                            ).toLocaleDateString()
                          : trainer.createdAt
                            ? new Date(
                                trainer.createdAt
                              ).toLocaleDateString()
                            : "—"}
                      </td>

                      {/* ACTIONS COLUMN */}
                      <td className="px-4 py-4">
                        <div className="flex min-w-[150px] flex-col gap-2">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditForm(trainer)}
                              className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
                            >
                              Edit
                            </button>
                          )}

                          {canDeactivate && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeactivateTrainer(trainer)
                              }
                              disabled={
                                deactivatingTrainerId === currentTrainerId
                              }
                              className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs font-bold text-danger transition hover:bg-danger hover:text-white disabled:opacity-50"
                            >
                              {deactivatingTrainerId === currentTrainerId
                                ? "Deactivating..."
                                : "Deactivate"}
                            </button>
                          )}

                          {!canEdit && !canDeactivate && (
                            <span className="text-xs text-muted">
                              No actions available
                            </span>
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
