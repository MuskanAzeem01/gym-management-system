
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  AdminTrainer,
  createTrainer,
  getAllTrainers,
  verifyTrainerEmailByAdmin,
} from "@/services/adminService";

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<AdminTrainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [otpValues, setOtpValues] = useState<Record<string, string>>({});
  const [verifyingTrainerId, setVerifyingTrainerId] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationSuccess, setVerificationSuccess] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const loadTrainers = useCallback(async () => {
    setLoadError("");

    try {
      const response = await getAllTrainers();
      setTrainers(response.trainers);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load trainers."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadTrainers();
  }, 0);

  return () => {
    window.clearTimeout(timer);
  };
}, [loadTrainers]);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleCreateTrainer(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setFormError("");
    setSuccessMessage("");
    setVerificationError("");
    setVerificationSuccess("");

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();
    const password = formData.password;

    if (!name || !email || !phone || !password) {
      setFormError("Please fill in all fields.");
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

    setSubmitting(true);

    try {
      const response = await createTrainer({
        name,
        email,
        phone,
        password,
      });

      setSuccessMessage(response.message);

      setFormData({
        name: "",
        email: "",
        phone: "",
        password: "",
      });

      setShowForm(false);

      await loadTrainers();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to create trainer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyTrainer(trainerId: string) {
    setVerificationError("");
    setVerificationSuccess("");

    const otp = otpValues[trainerId]?.trim() || "";

    if (!/^\d{6}$/.test(otp)) {
      setVerificationError(
        "Please enter a valid 6-digit OTP."
      );
      return;
    }

    setVerifyingTrainerId(trainerId);

    try {
      const response = await verifyTrainerEmailByAdmin(
        trainerId,
        otp
      );

      setTrainers((current) =>
        current.map((trainer) =>
          trainer._id === trainerId
            ? response.trainer
            : trainer
        )
      );

      setOtpValues((current) => ({
        ...current,
        [trainerId]: "",
      }));

      setVerificationSuccess(response.message);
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
      trainer.name.toLowerCase().includes(query) ||
      trainer.email.toLowerCase().includes(query)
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
            Manage your gym trainers and their accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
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

      {showForm && (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">
              Create Trainer Account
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

          <form
            onSubmit={handleCreateTrainer}
            className="space-y-5"
          >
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
                    {field.label}
                  </label>

                  <input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    value={formData[field.name as keyof typeof formData]}
                    onChange={handleChange}
                    disabled={submitting}
                    required
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                    placeholder={`Enter ${field.label.toLowerCase()}`}
                  />
                </div>
              ))}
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

      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Trainer Directory
            </h2>

            <p className="mt-1 text-sm text-muted">
              {trainers.length} trainer account(s)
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
            <table className="w-full min-w-187.5 text-left">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Trainer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Verification</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrainers.map((trainer) => (
                  <tr
                    key={trainer._id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="px-4 py-4">
                      <p className="font-semibold text-foreground">
                        {trainer.name}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {trainer.email}
                      </p>

                      {!trainer.isEmailVerified && (
                        <div className="mt-3 space-y-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={otpValues[trainer._id] || ""}
                            onChange={(event) => {
                              const value = event.target.value.replace(
                                /\D/g,
                                ""
                              );

                              setOtpValues((current) => ({
                                ...current,
                                [trainer._id]: value,
                              }));

                              setVerificationError("");
                              setVerificationSuccess("");
                            }}
                            placeholder="Enter 6-digit OTP"
                            disabled={
                              verifyingTrainerId === trainer._id
                            }
                            className="w-full max-w-187.5 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              void handleVerifyTrainer(trainer._id)
                            }
                            disabled={
                              verifyingTrainerId === trainer._id
                            }
                            className="block rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                          >
                            {verifyingTrainerId === trainer._id
                              ? "Verifying..."
                              : "Verify Email"}
                          </button>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 text-sm text-foreground">
                      {trainer.phone}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          trainer.isEmailVerified
                            ? "bg-success/10 text-success"
                            : "bg-warning/10 text-warning"
                        }`}
                      >
                        {trainer.isEmailVerified
                          ? "Verified"
                          : "Pending"}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          trainer.isActive
                            ? "bg-success/10 text-success"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {trainer.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-sm text-muted">
                      {new Date(
                        trainer.createdAt
                      ).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
