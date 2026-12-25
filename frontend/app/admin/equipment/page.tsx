
"use client";

import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import equipmentApi, {
  type Equipment,
  type EquipmentFormData,
  type Maintenance,
} from "@/lib/equipmentApi";
import {
  FiX,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiPackage,
  FiClipboard,
  FiTool,
  FiXCircle,
  FiCheckCircle,
  FiSettings,
} from "react-icons/fi";

const initialForm: EquipmentFormData = {
  name: "",
  category: "Cardio",
  brand: "",
  model: "",
  serialNumber: "",
  quantity: 1,
  purchaseDate: null,
  purchaseCost: 0,
  location: "",
  condition: "Good",
  status: "Available",
  description: "",
};

const initialMaintenanceForm = {
  maintenanceType: "Routine",
  description: "",
  maintenanceDate: new Date().toISOString().slice(0, 10),
  cost: 0,
  performedBy: "",
  nextMaintenanceDate: "",
  status: "Completed",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary";

const labelClass = "mb-2 block text-sm font-medium";

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EquipmentFormData>({ ...initialForm });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [maintenanceEquipment, setMaintenanceEquipment] =
    useState<Equipment | null>(null);
  const [maintenanceForm, setMaintenanceForm] = useState({
    ...initialMaintenanceForm,
  });
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [maintenanceError, setMaintenanceError] = useState("");

  const [showHistory, setShowHistory] = useState(false);
  const [historyEquipment, setHistoryEquipment] = useState<Equipment | null>(
    null
  );
  const [maintenanceHistory, setMaintenanceHistory] = useState<Maintenance[]>(
    []
  );
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchEquipment = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await equipmentApi.getAll();
      setEquipment(data || []);
    } catch (err: unknown) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Unable to load equipment."
          : "Something went wrong while loading equipment."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadEquipment = async () => {
      try {
        const data = await equipmentApi.getAll();

        if (isMounted) {
          setEquipment(data || []);
          setError("");
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(
            axios.isAxiosError(err)
              ? err.response?.data?.message || "Unable to load equipment."
              : "Something went wrong while loading equipment."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadEquipment();

    return () => {
      isMounted = false;
    };
  }, []);

  const availableCount = equipment.filter(
    (item) => item.status === "Available"
  ).length;

  const maintenanceCount = equipment.filter(
    (item) => item.status === "In Maintenance"
  ).length;

  const outOfServiceCount = equipment.filter(
    (item) => item.status === "Out of Service"
  ).length;

  const stats = [
    {
      title: "Total Equipment",
      value: equipment.length,
      icon: FiPackage,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      title: "Available",
      value: availableCount,
      icon: FiCheckCircle,
      color: "text-success",
      bg: "bg-success/10",
    },
    {
      title: "In Maintenance",
      value: maintenanceCount,
      icon: FiSettings,
      color: "text-warning",
      bg: "bg-warning/10",
    },
    {
      title: "Out of Service",
      value: outOfServiceCount,
      icon: FiXCircle,
      color: "text-red-400",
      bg: "bg-red-500/10",
    },
  ];

  const filteredEquipment = equipment.filter((item) =>
    `${item.name} ${item.category} ${item.brand || ""} ${item.location} ${item.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...initialForm });
    setFormError("");
    setShowEquipmentModal(true);
  };

  const openEditModal = (item: Equipment) => {
    setEditingId(item._id);

    setForm({
      name: item.name,
      category: item.category,
      brand: item.brand || "",
      model: item.model || "",
      serialNumber: item.serialNumber || "",
      quantity: item.quantity,
      purchaseDate: item.purchaseDate
        ? item.purchaseDate.slice(0, 10)
        : null,
      purchaseCost: item.purchaseCost || 0,
      location: item.location,
      condition: item.condition,
      status: item.status,
      description: item.description || "",
    });

    setFormError("");
    setShowEquipmentModal(true);
  };

  const handleFormChange = (
    field: keyof EquipmentFormData,
    value: string | number | null
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSaveEquipment = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSaving(true);
    setFormError("");

    try {
      const payload: EquipmentFormData = {
        ...form,
        quantity: Number(form.quantity),
        purchaseCost: Number(form.purchaseCost),
        purchaseDate: form.purchaseDate || null,
      };

      if (editingId) {
        await equipmentApi.update(editingId, payload);
      } else {
        await equipmentApi.create(payload);
      }

      setShowEquipmentModal(false);
      setEditingId(null);
      setForm({ ...initialForm });

      await fetchEquipment();
    } catch (err: unknown) {
      setFormError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Unable to save equipment."
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this equipment?")) {
      return;
    }

    try {
      await equipmentApi.delete(id);

      setEquipment((current) =>
        current.filter((item) => item._id !== id)
      );
    } catch (err: unknown) {
      alert(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Unable to delete equipment."
          : "Something went wrong."
      );
    }
  };

  const openMaintenanceModal = (item: Equipment) => {
    setMaintenanceEquipment(item);

    setMaintenanceForm({
      ...initialMaintenanceForm,
      maintenanceDate: new Date().toISOString().slice(0, 10),
    });

    setMaintenanceError("");
    setShowMaintenanceModal(true);
  };

  const handleSaveMaintenance = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!maintenanceEquipment) return;

    setMaintenanceSaving(true);
    setMaintenanceError("");

    try {
      await equipmentApi.createMaintenance({
        equipment: maintenanceEquipment._id,
        maintenanceType: maintenanceForm.maintenanceType,
        description: maintenanceForm.description,
        maintenanceDate: maintenanceForm.maintenanceDate,
        cost: Number(maintenanceForm.cost),
        performedBy: maintenanceForm.performedBy,
        nextMaintenanceDate:
          maintenanceForm.nextMaintenanceDate || null,
        status: maintenanceForm.status,
        notes: maintenanceForm.notes,
      });

      setShowMaintenanceModal(false);
      setMaintenanceEquipment(null);

      await fetchEquipment();
    } catch (err: unknown) {
      setMaintenanceError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to save maintenance record."
          : "Something went wrong."
      );
    } finally {
      setMaintenanceSaving(false);
    }
  };

  const openHistory = async (item: Equipment) => {
    setHistoryEquipment(item);
    setShowHistory(true);
    setHistoryLoading(true);
    setMaintenanceHistory([]);

    try {
      const data = await equipmentApi.getMaintenanceHistory(item._id);
      setMaintenanceHistory(data || []);
    } catch (err: unknown) {
      alert(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            "Unable to load maintenance history."
          : "Unable to load maintenance history."
      );

      setShowHistory(false);
    } finally {
      setHistoryLoading(false);
    }
  };

  const statusClass = (status: string) => {
    if (status === "Available") return "bg-success/10 text-success";
    if (status === "In Maintenance") return "bg-warning/10 text-warning";

    return "bg-red-500/10 text-red-400";
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="min-h-screen">
        <header className="hidden h-20 items-center justify-between border-b border-border bg-surface/70 px-8 lg:flex">
          <div>
            <p className="text-xs text-muted">GymFlow / Management</p>
            <p className="mt-1 text-sm font-semibold">
              Equipment Management
            </p>
          </div>

          <span className="rounded-full border border-success/20 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
            System Online
          </span>
        </header>

        <div className="mx-auto max-w-7xl p-5 md:p-8">
          <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                Facility Management
              </p>

              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Equipment Management
              </h2>

              <p className="mt-2 text-sm text-muted">
                Manage gym equipment, availability and maintenance records.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={openAddModal}
                className="flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-background hover:brightness-110"
              >
                <FiPlus size={18} />
                Add Equipment
              </button>

              <button
                type="button"
                onClick={fetchEquipment}
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold hover:border-primary disabled:opacity-60"
              >
                <FiRefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh Data
              </button>
            </div>
          </div>

          <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-border bg-surface p-6 hover:border-primary/40"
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
                    Equipment records in GymFlow
                  </p>
                </div>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="flex flex-col justify-between gap-5 border-b border-border p-5 md:flex-row md:items-center md:p-6">
              <div>
                <h3 className="text-lg font-bold">All Equipment</h3>

                <p className="mt-1 text-sm text-muted">
                  {equipment.length} equipment records registered
                </p>
              </div>

              <div className="relative w-full md:max-w-xs">
                <FiSearch
                  className="absolute left-4 top-3.5 text-muted"
                  size={17}
                />

                <input
                  type="text"
                  placeholder="Search equipment..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className={`${inputClass} pl-11`}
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
                <p className="text-sm text-muted">
                  Loading equipment...
                </p>
              </div>
            ) : filteredEquipment.length === 0 ? (
              <div className="py-16 text-center">
                <FiPackage className="mx-auto mb-4 text-4xl text-muted" />
                <p className="font-semibold">No equipment found</p>
                <p className="mt-2 text-sm text-muted">
                  Add equipment or try another search.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-275 text-left">
                  <thead>
                    <tr className="border-b border-border bg-background/50 text-xs uppercase tracking-wider text-muted">
                      <th className="px-5 py-4">Equipment</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Location</th>
                      <th className="px-5 py-4">Quantity</th>
                      <th className="px-5 py-4">Condition</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredEquipment.map((item) => (
                      <tr
                        key={item._id}
                        className="border-b border-border/70 hover:bg-background/60"
                      >
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                              <FiPackage size={19} />
                            </div>

                            <div>
                              <p className="text-sm font-semibold">
                                {item.name}
                              </p>

                              <p className="mt-1 text-xs text-muted">
                                {item.brand || "No brand"}{" "}
                                {item.model ? `• ${item.model}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5 text-sm text-muted">
                          {item.category}
                        </td>

                        <td className="px-5 py-5 text-sm text-muted">
                          {item.location}
                        </td>

                        <td className="px-5 py-5 text-sm font-medium">
                          {item.quantity}
                        </td>

                        <td className="px-5 py-5 text-sm text-muted">
                          {item.condition}
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass(item.status)}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {item.status}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              title="Maintenance history"
                              onClick={() => openHistory(item)}
                              className="rounded-lg border border-border p-2 text-muted hover:border-primary/40 hover:text-primary"
                            >
                              <FiClipboard size={16} />
                            </button>

                            <button
                              type="button"
                              title="Add maintenance"
                              onClick={() => openMaintenanceModal(item)}
                              className="rounded-lg border border-border p-2 text-muted hover:border-warning/40 hover:text-warning"
                            >
                              <FiTool size={16} />
                            </button>

                            <button
                              type="button"
                              title="Edit equipment"
                              onClick={() => openEditModal(item)}
                              className="rounded-lg border border-border p-2 text-muted hover:border-primary/40 hover:text-primary"
                            >
                              <FiEdit2 size={16} />
                            </button>

                            <button
                              type="button"
                              title="Delete equipment"
                              onClick={() => handleDelete(item._id)}
                              className="rounded-lg border border-border p-2 text-muted hover:border-red-500/30 hover:text-red-400"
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
                Showing {filteredEquipment.length} of {equipment.length} equipment records
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-muted">
            GymFlow Management System © 2026
          </p>
        </div>
      </section>

      {/* Add / Edit Equipment Modal */}
      {showEquipmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">
                  {editingId ? "Edit Equipment" : "Add New Equipment"}
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Enter equipment information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowEquipmentModal(false)}
                className="rounded-lg border border-border p-2 text-muted hover:text-foreground"
              >
                <FiX size={20} />
              </button>
            </div>

            {formError && (
              <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveEquipment} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Equipment Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => handleFormChange("name", e.target.value)}
                    placeholder="e.g. Treadmill"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Category *</label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) =>
                      handleFormChange("category", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option>Cardio</option>
                    <option>Strength</option>
                    <option>Free Weights</option>
                    <option>Accessories</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Brand</label>
                  <input
                    value={form.brand || ""}
                    onChange={(e) => handleFormChange("brand", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Model</label>
                  <input
                    value={form.model || ""}
                    onChange={(e) => handleFormChange("model", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Serial Number</label>
                  <input
                    value={form.serialNumber || ""}
                    onChange={(e) =>
                      handleFormChange("serialNumber", e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Quantity *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.quantity}
                    onChange={(e) =>
                      handleFormChange("quantity", Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Purchase Date</label>
                  <input
                    type="date"
                    value={form.purchaseDate || ""}
                    onChange={(e) =>
                      handleFormChange("purchaseDate", e.target.value || null)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Purchase Cost (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.purchaseCost || 0}
                    onChange={(e) =>
                      handleFormChange("purchaseCost", Number(e.target.value))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Location *</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) =>
                      handleFormChange("location", e.target.value)
                    }
                    placeholder="e.g. Cardio Section"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Condition</label>
                  <select
                    value={form.condition}
                    onChange={(e) =>
                      handleFormChange("condition", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option>New</option>
                    <option>Good</option>
                    <option>Fair</option>
                    <option>Poor</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Equipment Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      handleFormChange("status", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option>Available</option>
                    <option>In Maintenance</option>
                    <option>Out of Service</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Description</label>
                  <textarea
                    rows={3}
                    value={form.description || ""}
                    onChange={(e) =>
                      handleFormChange("description", e.target.value)
                    }
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowEquipmentModal(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold hover:bg-background"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-background hover:brightness-110 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Equipment"
                      : "Save Equipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance Modal */}
      {showMaintenanceModal && maintenanceEquipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Add Maintenance</h3>
                <p className="mt-1 text-sm text-muted">
                  {maintenanceEquipment.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowMaintenanceModal(false)}
                className="rounded-lg border border-border p-2 text-muted"
              >
                <FiX size={20} />
              </button>
            </div>

            {maintenanceError && (
              <div className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                {maintenanceError}
              </div>
            )}

            <form onSubmit={handleSaveMaintenance} className="space-y-4">
              <div>
                <label className={labelClass}>Maintenance Type *</label>
                <select
                  value={maintenanceForm.maintenanceType}
                  onChange={(e) =>
                    setMaintenanceForm((old) => ({
                      ...old,
                      maintenanceType: e.target.value,
                    }))
                  }
                  className={inputClass}
                >
                  <option>Routine</option>
                  <option>Repair</option>
                  <option>Inspection</option>
                  <option>Replacement</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Description *</label>
                <textarea
                  required
                  rows={3}
                  value={maintenanceForm.description}
                  onChange={(e) =>
                    setMaintenanceForm((old) => ({
                      ...old,
                      description: e.target.value,
                    }))
                  }
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Maintenance Date *</label>
                  <input
                    required
                    type="date"
                    value={maintenanceForm.maintenanceDate}
                    onChange={(e) =>
                      setMaintenanceForm((old) => ({
                        ...old,
                        maintenanceDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Cost (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={maintenanceForm.cost}
                    onChange={(e) =>
                      setMaintenanceForm((old) => ({
                        ...old,
                        cost: Number(e.target.value),
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Performed By</label>
                  <input
                    value={maintenanceForm.performedBy}
                    onChange={(e) =>
                      setMaintenanceForm((old) => ({
                        ...old,
                        performedBy: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Next Maintenance</label>
                  <input
                    type="date"
                    value={maintenanceForm.nextMaintenanceDate}
                    onChange={(e) =>
                      setMaintenanceForm((old) => ({
                        ...old,
                        nextMaintenanceDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Maintenance Status</label>
                  <select
                    value={maintenanceForm.status}
                    onChange={(e) =>
                      setMaintenanceForm((old) => ({
                        ...old,
                        status: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option>Pending</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Notes</label>
                  <textarea
                    rows={2}
                    value={maintenanceForm.notes}
                    onChange={(e) =>
                      setMaintenanceForm((old) => ({
                        ...old,
                        notes: e.target.value,
                      }))
                    }
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowMaintenanceModal(false)}
                  className="rounded-xl border border-border px-5 py-3 text-sm font-semibold hover:bg-background"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={maintenanceSaving}
                  className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-background disabled:opacity-60"
                >
                  {maintenanceSaving ? "Saving..." : "Save Maintenance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance History Modal */}
      {showHistory && historyEquipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <div className="my-auto max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">Maintenance History</h3>
                <p className="mt-1 text-sm text-muted">
                  {historyEquipment.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="rounded-lg border border-border p-2 text-muted"
              >
                <FiX size={20} />
              </button>
            </div>

            {historyLoading ? (
              <div className="py-12 text-center">
                <FiRefreshCw className="mx-auto mb-3 animate-spin text-2xl text-primary" />
                <p className="text-sm text-muted">
                  Loading maintenance history...
                </p>
              </div>
            ) : maintenanceHistory.length === 0 ? (
              <div className="py-12 text-center">
                <FiClipboard className="mx-auto mb-3 text-3xl text-muted" />
                <p className="font-semibold">No maintenance records</p>
                <p className="mt-2 text-sm text-muted">
                  No maintenance history is available for this equipment.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {maintenanceHistory.map((record) => (
                  <div
                    key={record._id}
                    className="rounded-xl border border-border bg-background p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">
                          {record.maintenanceType}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {record.maintenanceDate
                            ? new Date(
                                record.maintenanceDate
                              ).toLocaleDateString()
                            : "Date unavailable"}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          record.status === "Completed"
                            ? "bg-success/10 text-success"
                            : record.status === "In Progress"
                              ? "bg-warning/10 text-warning"
                              : "bg-primary/10 text-primary"
                        }`}
                      >
                        {record.status}
                      </span>
                    </div>

                    <p className="mt-4 text-sm text-muted">
                      {record.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-4 text-xs text-muted">
                      <span>
                        Cost: Rs. {(record.cost || 0).toLocaleString()}
                      </span>

                      {record.performedBy && (
                        <span>Performed by: {record.performedBy}</span>
                      )}

                      {record.nextMaintenanceDate && (
                        <span>
                          Next:{" "}
                          {new Date(
                            record.nextMaintenanceDate
                          ).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {record.notes && (
                      <p className="mt-3 text-xs text-muted">
                        Notes: {record.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-border pt-5">
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="rounded-xl border border-border px-5 py-3 text-sm font-semibold hover:bg-background"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
