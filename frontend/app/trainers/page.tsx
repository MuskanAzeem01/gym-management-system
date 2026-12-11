
"use client";
import axios from "axios";
import Link from "next/link";

// React hooks aur form event type
import { useEffect, useState, type FormEvent } from "react";
import {
  FiActivity,
  FiHome,
  FiUsers,
  FiUserPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiPhone,
  FiRefreshCw,
  FiMenu,
  FiX,
  FiCreditCard,
  FiCalendar,
  FiDollarSign,
  FiPlus,
} from "react-icons/fi";

import {
  getTrainers,
  deleteTrainer,
  createTrainer,
  type Trainer,
  updateTrainer,
} from "@/lib/trainerApi";

export default function TrainersPage() {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  // Edit Trainer modal control karne ke liye
  const [showEditModal, setShowEditModal] = useState(false);

  // Selected trainer ki ID store karne ke liye
  const [editingTrainerId, setEditingTrainerId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    specialization: "",
    experience: "",
    salary: "",
    joiningDate: "",
    status: "Active" as "Active" | "Inactive",
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getTrainers();
      setTrainers(response.data || []);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Unable to load trainers."
        );
      } else {
        setError("Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadTrainers = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getTrainers();
        setTrainers(response.data || []);
      } catch (err: unknown) {
        if (axios.isAxiosError(err)) {
          alert(
            err.response?.data?.message || "Unable to delete trainer."
          );
        } else {
          alert("Something went wrong.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadTrainers();
  }, []);


  // Add Trainer form submit handler
  const handleAddTrainer = async (e: FormEvent<HTMLFormElement>) => {
    // Page reload hone se rokta hai
    e.preventDefault();

    // Loading start aur previous error clear
    setSaving(true);
    setFormError("");

    try {
      // Form data backend API ko send karna
      await createTrainer({
        ...formData,
        experience: Number(formData.experience),
        salary: Number(formData.salary),
        joiningDate: formData.joiningDate || undefined,
      });

      // Form successfully save hone par modal close
      setShowAddModal(false);

      // Form fields reset karna
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        specialization: "",
        experience: "",
        salary: "",
        joiningDate: "",
        status: "Active",
      });

      // Latest trainers list dobara load karna
      await fetchTrainers();

    } catch (err: unknown) {
      // API error ko safely handle karna
      if (axios.isAxiosError(err)) {
        setFormError(
          err.response?.data?.message || "Unable to add trainer."
        );
      } else {
        setFormError("Something went wrong.");
      }
    } finally {
      // Loading stop karna
      setSaving(false);
    }
  };


  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this trainer?"
    );

    if (!confirmed) return;

    try {
      await deleteTrainer(id);
      setTrainers((previous) =>
        previous.filter((trainer) => trainer._id !== id)
      );
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        alert(
          err.response?.data?.message || "Unable to delete trainer."
        );
      } else {
        alert("Something went wrong.");
      }
    }
  };

  const filteredTrainers = trainers.filter((trainer) =>
    `${trainer.fullName} ${trainer.email} ${trainer.specialization}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeCount = trainers.filter(
    (trainer) => trainer.status === "Active"
  ).length;

  const inactiveCount = trainers.length - activeCount;

  const stats = [
    {
      title: "Total Trainers",
      value: trainers.length,
      icon: FiUsers,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      title: "Active Trainers",
      value: activeCount,
      icon: FiUserPlus,
      color: "text-success",
      bg: "bg-success/10",
    },
    {
      title: "Inactive Trainers",
      value: inactiveCount,
      icon: FiActivity,
      color: "text-warning",
      bg: "bg-warning/10",
    },
  ];
  // Selected trainer ki details Edit form mein load karna
  const handleEditTrainer = (trainer: Trainer) => {
    setEditingTrainerId(trainer._id);

    // Existing trainer ki details form mein fill karna
    setFormData({
      fullName: trainer.fullName,
      email: trainer.email,
      phone: trainer.phone,
      specialization: trainer.specialization,
      experience: String(trainer.experience),
      salary: String(trainer.salary),
      joiningDate: trainer.joiningDate
        ? trainer.joiningDate.split("T")[0]
        : "",
      status: trainer.status,
    });

    // Previous errors clear aur Edit modal open
    setFormError("");
    setShowEditModal(true);
  };

  // Edited trainer ki details backend par update karna
  const handleUpdateTrainer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Trainer ID available honi chahiye
    if (!editingTrainerId) return;

    setSaving(true);
    setFormError("");

    try {
      // Updated details API ke through MongoDB mein save karna
      await updateTrainer(editingTrainerId, {
        ...formData,
        experience: Number(formData.experience),
        salary: Number(formData.salary),
        joiningDate: formData.joiningDate || undefined,
      });

      // Update successful hone par modal close
      setShowEditModal(false);
      setEditingTrainerId(null);

      // Form reset karna
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        specialization: "",
        experience: "",
        salary: "",
        joiningDate: "",
        status: "Active",
      });

      // Updated trainers list reload karna
      await fetchTrainers();

    } catch (err: unknown) {
      // API errors handle karna
      if (axios.isAxiosError(err)) {
        setFormError(
          err.response?.data?.message || "Unable to update trainer."
        );
      } else {
        setFormError("Something went wrong.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">

      {/* Mobile Header */}
      <div className="flex items-center justify-between border-b border-border bg-surface px-5 py-4 lg:hidden">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <FiActivity className="text-xl text-background" />
          </div>
          <span className="text-lg font-bold tracking-wide">GymFlow</span>
        </div>

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg border border-border p-2 text-muted"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <FiActivity className="text-2xl text-background" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide">GymFlow</h1>
            <p className="text-[10px] tracking-[0.2em] text-muted">
              MANAGEMENT SYSTEM
            </p>
          </div>
        </div>

        <div className="px-5 pt-8">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
            Workspace
          </p>

          <nav className="space-y-2">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted transition hover:bg-background hover:text-foreground"
            >
              <FiHome size={18} />
              Overview
            </Link>

            <a
              href="/trainers"
              className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary"
            >
              <FiUsers size={18} />
              Trainers
              <span className="ml-auto h-2 w-2 rounded-full bg-primary" />
            </a>
          </nav>

          <p className="mb-4 mt-9 px-3 text-xs font-semibold uppercase tracking-widest text-muted">
            Management
          </p>

          <div className="space-y-2">
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted">
              <FiCreditCard size={18} />
              Memberships
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted">
              <FiDollarSign size={18} />
              Payments
            </div>
            <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-muted">
              <FiCalendar size={18} />
              Scheduling
            </div>
          </div>
        </div>

        <div className="mt-auto border-t border-border p-5">
          <div className="flex items-center gap-3 rounded-xl bg-background p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
              A
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Gym Admin</p>
              <p className="text-xs text-muted">Administrator</p>
            </div>
            <span className="ml-auto h-2 w-2 rounded-full bg-success" />
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          aria-label="Close navigation"
        />
      )}

      {/* Main Content */}
      <section className="min-h-screen lg:pl-64">

        {/* Top Bar */}
        <header className="hidden h-20 items-center justify-between border-b border-border bg-surface/70 px-8 lg:flex">
          <div>
            <p className="text-xs text-muted">GymFlow / Management</p>
            <p className="mt-1 text-sm font-semibold">Trainer Management</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full border border-success/20 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
              System Online
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
              A
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-7xl p-5 md:p-8">

          {/* Page Heading */}
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                Team Management
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Trainer Management
              </h2>
              <p className="mt-2 text-sm text-muted">
                Manage your gym trainers and their information.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              <button
                onClick={() => {
                  setShowAddModal(true);
                  setFormError("");
                }}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-background transition hover:brightness-110"
              >
                <FiPlus size={18} />
                Add Trainer
              </button>

              <button
                onClick={fetchTrainers}
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-foreground transition hover:border-primary disabled:opacity-60"
              >
                <FiRefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh Data
              </button>

            </div>
          </div>

          {/* Statistics */}
          <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/40"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-muted">
                      {stat.title}
                    </p>
                    <div className={`rounded-xl p-3 ${stat.bg}`}>
                      <Icon className={stat.color} size={21} />
                    </div>
                  </div>

                  <h3 className="mt-5 text-3xl font-bold tabular-nums">
                    {stat.value.toString().padStart(2, "0")}
                  </h3>

                  <p className="mt-2 text-xs text-muted">
                    Registered in GymFlow
                  </p>
                </div>
              );
            })}
          </div>

          {/* Trainers Table */}
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">

            <div className="flex flex-col justify-between gap-5 border-b border-border p-5 md:flex-row md:items-center md:p-6">
              <div>
                <h3 className="text-lg font-bold">All Trainers</h3>
                <p className="mt-1 text-sm text-muted">
                  {trainers.length} trainers registered
                </p>
              </div>

              <div className="relative w-full md:max-w-xs">
                <FiSearch
                  className="absolute left-4 top-3.5 text-muted"
                  size={17}
                />
                <input
                  type="text"
                  placeholder="Search trainers..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background py-3 pl-11 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-primary"
                />
              </div>
            </div>

            {error && (
              <div className="m-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
                {error}
              </div>
            )}

            {loading ? (
              <div className="py-16 text-center">
                <FiRefreshCw className="mx-auto mb-3 animate-spin text-2xl text-primary" />
                <p className="text-sm text-muted">Loading trainers...</p>
              </div>
            ) : filteredTrainers.length === 0 ? (
              <div className="py-16 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-background">
                  <FiUsers className="text-3xl text-muted" />
                </div>
                <p className="font-semibold">No trainers found</p>
                <p className="mt-2 text-sm text-muted">
                  Add a trainer or try another search.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-212.5 text-left">
                  <thead>
                    <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-wider text-muted">
                      <th className="px-5 py-4 font-semibold">Trainer</th>
                      <th className="px-5 py-4 font-semibold">Contact</th>
                      <th className="px-5 py-4 font-semibold">Specialization</th>
                      <th className="px-5 py-4 font-semibold">Experience</th>
                      <th className="px-5 py-4 font-semibold">Salary</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredTrainers.map((trainer) => (
                      <tr
                        key={trainer._id}
                        className="border-b border-border/70 transition last:border-0 hover:bg-background/60"
                      >
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                              {trainer.fullName
                                .split(" ")
                                .map((part) => part[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-semibold">
                                {trainer.fullName}
                              </p>
                              <p className="mt-1 text-xs text-muted">
                                {trainer.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <div className="flex items-center gap-2 text-sm text-muted">
                            <FiPhone size={14} />
                            {trainer.phone}
                          </div>
                        </td>

                        <td className="px-5 py-5 text-sm text-muted">
                          {trainer.specialization}
                        </td>

                        <td className="px-5 py-5 text-sm text-muted">
                          {trainer.experience} years
                        </td>

                        <td className="px-5 py-5 text-sm font-medium">
                          Rs. {trainer.salary.toLocaleString()}
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${trainer.status === "Active"
                                ? "bg-success/10 text-success"
                                : "bg-warning/10 text-warning"
                              }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${trainer.status === "Active"
                                  ? "bg-success"
                                  : "bg-warning"
                                }`}
                            />
                            {trainer.status}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <div className="flex items-center gap-2">
                            {/* Selected trainer ka Edit modal open karna */}
                            <button
                              type="button"
                              title="Edit trainer"
                              onClick={() => handleEditTrainer(trainer)}
                              className="rounded-lg border border-border p-2 text-muted transition hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                            >
                              <FiEdit2 size={16} />
                            </button>
                            <button
                              title="Delete trainer"
                              onClick={() => handleDelete(trainer._id)}
                              className="rounded-lg border border-border p-2 text-muted transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-border px-5 py-4">
              <p className="text-xs text-muted">
                Showing {filteredTrainers.length} of {trainers.length} trainers
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-muted">
            GymFlow Management System © 2026
          </p>
        </div>
      </section>

      {/* Add Trainer Modal - New trainer ki details enter karne ke liye */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          {/* Modal Card */}
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-surface shadow-2xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <h2 className="text-xl font-bold">Add New Trainer</h2>
                <p className="mt-1 text-sm text-muted">
                  Enter trainer information below.
                </p>
              </div>


              {/* Close button - modal band karega */}
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border border-border p-2 text-muted hover:bg-background hover:text-foreground"
                aria-label="Close modal"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Form submit hone par handleAddTrainer execute hoga */}
            <form onSubmit={handleAddTrainer} className="space-y-5 p-5">

              {/* Trainer Name */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Enter trainer name"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Email and Phone */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="trainer@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="03XXXXXXXXX"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Specialization */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Specialization
                </label>
                <input
                  type="text"
                  placeholder="e.g. Weight Training"
                  value={formData.specialization}
                  onChange={(e) =>
                    setFormData({ ...formData, specialization: e.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Experience and Salary */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 3"
                    value={formData.experience}
                    onChange={(e) =>
                      setFormData({ ...formData, experience: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Monthly Salary (Rs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 50000"
                    value={formData.salary}
                    onChange={(e) =>
                      setFormData({ ...formData, salary: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Joining Date and Status */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) =>
                      setFormData({ ...formData, joiningDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as "Active" | "Inactive",
                      })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Form Error Message */}
              {formError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {formError}
                </p>
              )}

              {/* Form Buttons */}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-border pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-muted hover:bg-background"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-background hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Trainer"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          {/* Modal Card */}
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-surface shadow-2xl">

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <h2 className="text-xl font-bold">Edit Trainer</h2>
                <p className="mt-1 text-sm text-muted">
                  Enter trainer information below.
                </p>
              </div>


              {/* Close button - modal band karega */}
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg border border-border p-2 text-muted hover:bg-background hover:text-foreground"
                aria-label="Close modal"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Form submit hone par handleAddTrainer execute hoga */}
            <form onSubmit={handleUpdateTrainer} className="space-y-5 p-5">

              {/* Trainer Name */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Enter trainer name"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Email and Phone */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="trainer@example.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="03XXXXXXXXX"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Specialization */}
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Specialization
                </label>
                <input
                  type="text"
                  placeholder="e.g. Weight Training"
                  value={formData.specialization}
                  onChange={(e) =>
                    setFormData({ ...formData, specialization: e.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Experience and Salary */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 3"
                    value={formData.experience}
                    onChange={(e) =>
                      setFormData({ ...formData, experience: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Monthly Salary (Rs.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 50000"
                    value={formData.salary}
                    onChange={(e) =>
                      setFormData({ ...formData, salary: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Joining Date and Status */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={formData.joiningDate}
                    onChange={(e) =>
                      setFormData({ ...formData, joiningDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as "Active" | "Inactive",
                      })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Form Error Message */}
              {formError && (
                <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {formError}
                </p>
              )}

              {/* Form Buttons */}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-border pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-muted hover:bg-background"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-background hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Trainer"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </main>
  );
}
