
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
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

const initialFormData = {
  name: "",
  email: "",
  phone: "",
  password: "",
  specialization: "",
  experience: "",
  salary: "",
  joiningDate: "",
  availableDays: [] as string[],
  startTime: "09:00",
  endTime: "17:00",
  availabilityStatus: "Available" as "Available" | "Unavailable",
  status: "Active" as "Active" | "Inactive",
};

type TrainerFormData = typeof initialFormData;

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<AdminTrainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<AdminTrainer | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [deactivatingId, setDeactivatingId] = useState("");
  const [otpValues, setOtpValues] = useState<Record<string, string>>({});
  const [verifyingTrainerId, setVerifyingTrainerId] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState("");

  const [formData, setFormData] = useState<TrainerFormData>(initialFormData);

  const loadTrainers = useCallback(async () => {
    setLoadError("");

    try {
      const response = await getAllTrainers();
      setTrainers(response.trainers);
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

  function resetForm() {
    setFormData(initialFormData);
    setEditingTrainer(null);
    setShowForm(false);
    setFormError("");
  }

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleDayChange(day: string) {
    setFormData((current) => ({
      ...current,
      availableDays: current.availableDays.includes(day)
        ? current.availableDays.filter((item) => item !== day)
        : [...current.availableDays, day],
    }));
  }

  function openCreateForm() {
    setEditingTrainer(null);
    setFormData(initialFormData);
    setFormError("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditForm(trainer: AdminTrainer) {
    setEditingTrainer(trainer);
    setFormError("");
    setSuccessMessage("");

    setFormData({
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
      joiningDate: trainer.joiningDate
        ? trainer.joiningDate.substring(0, 10)
        : "",
      availableDays: trainer.availableDays || [],
      startTime: trainer.workingHours?.startTime || "09:00",
      endTime: trainer.workingHours?.endTime || "17:00",
      availabilityStatus: trainer.availabilityStatus || "Available",
      status: trainer.status || (trainer.isActive ? "Active" : "Inactive"),
    });

    setShowForm(true);
  }

  async function handleSubmitTrainer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");
    setVerificationError("");
    setVerificationSuccess("");

    const name = formData.name.trim();
    const phone = formData.phone.trim();
    const specialization = formData.specialization.trim();
    const experience = Number(formData.experience);
    const salary = Number(formData.salary);

    if (
      !name ||
      !phone ||
      !specialization ||
      formData.experience === "" ||
      formData.salary === ""
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }

    if (name.length > 80 || phone.length > 20) {
      setFormError("Name or phone number is too long.");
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

    setSubmitting(true);

    try {
      if (editingTrainer) {
        const trainerId =
          editingTrainer.userId ||
          editingTrainer.profileId ||
          editingTrainer._id;

        const payload: UpdateTrainerPayload = {
          fullName: name,
          phone,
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

        const response = await updateTrainer(trainerId, payload);

        setSuccessMessage(response.message || "Trainer updated successfully.");
      } else {
        const email = formData.email.trim().toLowerCase();
        const password = formData.password;

        if (!email || !password) {
          setFormError("Email and password are required.");
          setSubmitting(false);
          return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFormError("Please enter a valid email address.");
          setSubmitting(false);
          return;
        }

        if (email.length > 254) {
          setFormError("Email address is too long.");
          setSubmitting(false);
          return;
        }

        if (password.length < 8) {
          setFormError("Password must be at least 8 characters.");
          setSubmitting(false);
          return;
        }

        if (new TextEncoder().encode(password).length > 72) {
          setFormError("Password is too long.");
          setSubmitting(false);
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

        const response = await createTrainer(payload);
        setSuccessMessage(
          response.message || "Trainer created successfully."
        );
      }

      resetForm();
      await loadTrainers();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : editingTrainer
            ? "Unable to update trainer."
            : "Unable to create trainer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeactivateTrainer(trainer: AdminTrainer) {
    const displayName = trainer.fullName || trainer.name;
    const trainerId =
      trainer.userId || trainer.profileId || trainer._id;

    const confirmed = window.confirm(
      `Deactivate ${displayName}?\n\nThe trainer record and existing assignments will be retained. This will not permanently delete the trainer.`
    );

    if (!confirmed) return;

    setDeactivatingId(trainerId);
    setSuccessMessage("");
    setVerificationError("");

    try {
      const response = await deactivateTrainer(trainerId);

      setSuccessMessage(
        response.message || `${displayName} has been deactivated.`
      );

      await loadTrainers();
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to deactivate trainer."
      );
    } finally {
      setDeactivatingId("");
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

  const filteredTrainers = trainers.filter((trainer) => {
    const query = search.toLowerCase();

    return (
      (trainer.fullName || trainer.name).toLowerCase().includes(query) ||
      trainer.email.toLowerCase().includes(query) ||
      (trainer.specialization || "").toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-8">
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
          onClick={openCreateForm}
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

      {showForm && (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">
              {editingTrainer ? "Edit Trainer Profile" : "Create Trainer Account & Profile"}
            </h2>

            <button
              type="button"
              disabled={submitting}
              onClick={resetForm}
              className="text-sm text-muted hover:text-foreground"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSubmitTrainer} className="space-y-6">
            <div>
              <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-primary">
                {editingTrainer ? "Trainer Details" : "Account Details"}
              </h3>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Full Name *
                  </label>
                  <input
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                    placeholder="Enter full name"
                  />
                </div>

                {!editingTrainer && (
                  <>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-foreground">
                        Email Address *
                      </label>
                      <input
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleChange}
                        disabled={submitting}
                        required
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                        placeholder="Enter email address"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-foreground">
                        Password *
                      </label>
                      <input
                        name="password"
                        type="password"
                        value={formData.password}
                        onChange={handleChange}
                        disabled={submitting}
                        required
                        minLength={8}
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                        placeholder="At least 8 characters"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-foreground">
                    Phone Number *
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              {editingTrainer && (
                <p className="mt-3 text-xs text-muted">
                  Email and password are not editable from this profile form.
                </p>
              )}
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
                    onChange={handleChange}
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
                    onChange={handleChange}
                    required
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                    placeholder="e.g. 3"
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
                    onChange={handleChange}
                    required
                    disabled={submitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                    placeholder="Enter salary"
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
                    onChange={handleChange}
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
                    onChange={handleChange}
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
                    onChange={handleChange}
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
                    onChange={handleChange}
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
                    onChange={handleChange}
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
                        onChange={() => handleDayChange(day)}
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
                {submitting
                  ? editingTrainer
                    ? "Updating..."
                    : "Creating..."
                  : editingTrainer
                    ? "Save Changes"
                    : "Create Trainer"}
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={resetForm}
                className="rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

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

        {loading ? (
          <p className="py-10 text-center text-sm text-muted">
            Loading trainers...
          </p>
        ) : loadError ? (
          <div className="py-8 text-center">
            <p className="text-sm text-danger">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadTrainers();
              }}
              className="mt-3 text-sm font-semibold text-primary"
            >
              Try Again
            </button>
          </div>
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
                  const trainerId =
                    trainer.userId || trainer.profileId || trainer._id;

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
                                const value = event.target.value.replace(/\D/g, "");

                                setOtpValues((current) => ({
                                  ...current,
                                  [trainer.userId as string]: value,
                                }));

                                setVerificationError("");
                                setVerificationSuccess("");
                              }}
                              placeholder="Enter 6-digit OTP"
                              disabled={verifyingTrainerId === trainer.userId}
                              className="w-full max-w-[220px] rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                            />

                            <button
                              type="button"
                              onClick={() =>
                                void handleVerifyTrainer(trainer.userId as string)
                              }
                              disabled={verifyingTrainerId === trainer.userId}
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
                          ? new Date(trainer.joiningDate).toLocaleDateString()
                          : new Date(trainer.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-2">
                          {trainer.profileExists && (
                            <button
                              type="button"
                              onClick={() => openEditForm(trainer)}
                              className="rounded-lg border border-primary/30 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/10"
                            >
                              Edit
                            </button>
                          )}

                          {rowStatus === "Active" && (
                            <button
                              type="button"
                              onClick={() => void handleDeactivateTrainer(trainer)}
                              disabled={deactivatingId === trainerId}
                              className="rounded-lg border border-danger/30 px-3 py-2 text-xs font-semibold text-danger transition hover:bg-danger/10 disabled:opacity-50"
                            >
                              {deactivatingId === trainerId
                                ? "Deactivating..."
                                : "Deactivate"}
                            </button>
                          )}

                          {rowStatus === "Inactive" && (
                            <span className="text-xs text-muted">
                              Inactive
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
