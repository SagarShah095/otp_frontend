"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { customerApi } from "@/lib/api";
import {
  exportCustomersToExcel,
  formatDate,
  STATUS_STYLES,
} from "@/lib/format";
import {
  CheckCircleIcon,
  ClipboardListIcon,
  DownloadIcon,
  EditIcon,
  EyeIcon,
  LogOutIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { ConfirmModal } from "@/components/ConfirmModal";
import { CustomerModal } from "@/components/CustomerModal";
import { CustomerDetailModal } from "@/components/CustomerDetailModal";
import { ProfileModal } from "@/components/ProfileModal";

export default function EmployeeDashboardPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState({ totalCustomers: 0, byStatus: {} });
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [fetching, setFetching] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: "",
    message: "",
    onConfirm: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Route protection
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "employee") {
      router.replace("/admin");
    }
  }, [loading, user, router]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await customerApi.stats();
      setStats(res.data || { totalCustomers: 0, byStatus: {} });
    } catch (err) {
      showToast(err.message || "Failed to load statistics.", "error");
    }
  }, [showToast]);

  const fetchCustomers = useCallback(async () => {
    setFetching(true);
    try {
      const res = await customerApi.list({
        page,
        limit: 12,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setCustomers(res.data || []);
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 },
      );
    } catch (err) {
      showToast(err.message || "Failed to load registered data.", "error");
    } finally {
      setFetching(false);
    }
  }, [page, search, statusFilter, showToast]);

  useEffect(() => {
    if (!user || user.role !== "employee") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchStats();
    });
    return () => {
      active = false;
    };
  }, [user, fetchStats]);

  useEffect(() => {
    if (!user || user.role !== "employee") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchCustomers();
    });
    return () => {
      active = false;
    };
  }, [user, fetchCustomers]);

  const handleSaveCustomerModal = async (payload) => {
    if (editingCustomer?._id) {
      await customerApi.update(editingCustomer._id, payload);
      showToast("Customer entry updated.");
    } else {
      await customerApi.create(payload);
      showToast(
        payload.withOtp
          ? "Customer registered and OTP verified successfully."
          : "Customer registered successfully.",
      );
    }
    await Promise.all([fetchCustomers(), fetchStats()]);
  };

  const requestDeleteCustomer = (customer) => {
    setConfirmState({
      open: true,
      title: "Delete Customer Entry",
      message: `Are you sure you want to delete "${customer.name}" (${customer.phone})?`,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await customerApi.remove(customer._id);
          showToast("Customer entry deleted.");
          setConfirmState((prev) => ({ ...prev, open: false }));
          await Promise.all([fetchCustomers(), fetchStats()]);
        } catch (err) {
          showToast(err.message || "Failed to delete entry.", "error");
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleExportCsv = async () => {
    if (exportingCsv) return;
    setExportingCsv(true);
    try {
      const allCustomers = await customerApi.listAll({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      if (allCustomers.length === 0) {
        showToast("No registered records to export.", "error");
        return;
      }
      await exportCustomersToExcel(
        allCustomers,
        "my-registered-customers.xlsx",
      );
      showToast(`Exported ${allCustomers.length} records to Excel.`);
    } catch (err) {
      showToast(err.message || "Failed to export Excel.", "error");
    } finally {
      setExportingCsv(false);
    }
  };

  if (loading || !user || user.role !== "employee") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
          <p className="text-sm font-medium">Loading Employee Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <UsersIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                  Employee Portal
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  /employee
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                Register customers with or without OTP and manage your entries
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                fetchStats();
                fetchCustomers();
                showToast("Records refreshed.");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50"
              aria-label="Refresh"
            >
              <RefreshIcon className="w-4 h-4 text-slate-500" />
              <span className="hidden md:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 sm:px-3 sm:py-1.5 text-left hover:bg-slate-100"
              aria-label="Open profile"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white uppercase">
                {user.name?.charAt(0) || "E"}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-slate-900 max-w-[120px] truncate">
                  {user.name}
                </p>
                <p className="text-[11px] text-slate-500 max-w-[120px] truncate">
                  {user.email}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                showToast("Signed out successfully.", "info");
                router.replace("/login");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2 sm:px-3 sm:py-2 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-100"
              aria-label="Logout"
            >
              <LogOutIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* KPI Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatBox
            label="My Total"
            value={stats.totalCustomers ?? 0}
            icon={<ClipboardListIcon className="w-5 h-5 text-emerald-600" />}
            bg="bg-emerald-50"
          />
          <StatBox
            label="Active"
            value={stats.byStatus?.active ?? 0}
            icon={<CheckCircleIcon className="w-5 h-5 text-sky-600" />}
            bg="bg-sky-50"
          />
          <StatBox
            label="Pending"
            value={stats.byStatus?.pending ?? 0}
            icon={<ClipboardListIcon className="w-5 h-5 text-amber-600" />}
            bg="bg-amber-50"
          />
          <StatBox
            label="Completed"
            value={stats.byStatus?.completed ?? 0}
            icon={<CheckCircleIcon className="w-5 h-5 text-indigo-600" />}
            bg="bg-indigo-50"
          />
        </section>

        {/* Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              My Registered Customer Data
            </h2>
            <p className="text-xs text-slate-500">
              Add customer name, contact number (With OTP or Without OTP), ref
              name, and village.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exportingCsv}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <DownloadIcon className="w-4 h-4 text-slate-500" />
              {exportingCsv ? "Exporting..." : "Export Excel"}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingCustomer(null);
                setModalOpen(true);
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 shadow-xs"
            >
              <PlusIcon className="w-4 h-4" />
              Add Customer
            </button>
          </div>
        </div>

        {/* Table / Mobile Cards */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-3.5 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between bg-slate-50/50">
            <div className="relative flex-1 sm:max-w-md">
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search customer name, contact, ref name, village..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="flex-1 sm:flex-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 sm:py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="inactive">Inactive</option>
              </select>

              {(search || statusFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("");
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Mobile Card View (< md) */}
          <div className="md:hidden divide-y divide-slate-100">
            {fetching ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Loading your registered data...
              </div>
            ) : customers.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No registered customer entries yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tap &quot;Add Customer&quot; to register a new customer with
                  or without OTP.
                </p>
              </div>
            ) : (
              customers.map((c) => (
                <div key={c._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-semibold text-slate-900 truncate">
                          {c.name}
                        </p>
                        {c.otpVerified && (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            OTP Verified
                          </span>
                        )}
                      </div>
                      {c.registrationId && (
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {c.registrationId}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        STATUS_STYLES[c.status] || STATUS_STYLES.active
                      }`}
                    >
                      {c.status || "active"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
                    <div>
                      <span className="text-slate-400 block">Contact</span>
                      <a
                        href={`tel:${c.phone}`}
                        className="font-mono font-medium text-emerald-700"
                      >
                        {c.phone}
                      </a>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Village</span>
                      <span className="font-medium text-slate-800">
                        {c.village || c.city || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Ref Name</span>
                      <span className="font-medium text-slate-800">
                        {c.refName || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Purpose</span>
                      <span className="font-medium text-slate-800 truncate block">
                        {c.purpose || "—"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-400">
                      {formatDate(c.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingCustomer(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <EyeIcon className="w-3.5 h-3.5" />
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomer(c);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700"
                      >
                        <EditIcon className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteCustomer(c)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Customer Name</th>
                  <th className="py-3.5 px-4">Contact Number</th>
                  <th className="py-3.5 px-4">Ref Name</th>
                  <th className="py-3.5 px-4">Village</th>
                  <th className="py-3.5 px-4">Purpose / Status</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {fetching ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-slate-500"
                    >
                      Loading your registered data...
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center">
                      <p className="text-sm font-medium text-slate-700">
                        No registered customer entries yet
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Click &quot;Add Customer&quot; to register a new
                        customer with or without OTP.
                      </p>
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr
                      key={c._id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-slate-900">
                            {c.name}
                          </p>
                          {c.otpVerified && (
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                              OTP Verified
                            </span>
                          )}
                        </div>
                        {(c.registrationId || c.company || c.email) && (
                          <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[220px]">
                            {c.registrationId ? `${c.registrationId} · ` : ""}
                            {c.company || c.email}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm text-slate-800">
                          <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                          {c.phone}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {c.refName || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="py-3.5 px-4">
                        {c.village || c.city ? (
                          <span className="inline-flex items-center gap-1 text-slate-800">
                            <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {c.village || c.city}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {c.address && (
                          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[180px]">
                            {c.address}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            STATUS_STYLES[c.status] || STATUS_STYLES.active
                          }`}
                        >
                          {c.status || "active"}
                        </span>
                        {c.purpose && (
                          <p className="text-xs text-slate-500 mt-1 truncate max-w-[160px]">
                            {c.purpose}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingCustomer(c)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                            title="View full details"
                          >
                            <EyeIcon className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCustomer(c);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                            title="Edit entry"
                          >
                            <EditIcon className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteCustomer(c)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete entry"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-4 sm:px-6 py-3.5 bg-slate-50/60 text-xs sm:text-sm">
              <p className="text-slate-600">
                Page{" "}
                <span className="font-semibold text-slate-900">
                  {pagination.page}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-900">
                  {pagination.totalPages}
                </span>{" "}
                <span className="hidden sm:inline">
                  ({pagination.total} total)
                </span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(pagination.page - 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage(pagination.page + 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <CustomerModal
        open={modalOpen}
        initialData={editingCustomer}
        onClose={() => {
          setModalOpen(false);
          setEditingCustomer(null);
        }}
        onSubmit={handleSaveCustomerModal}
      />

      <CustomerDetailModal
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        onEdit={(c) => {
          setEditingCustomer(c);
          setModalOpen(true);
        }}
      />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onSaved={(msg) => showToast(msg)}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        loading={confirmLoading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

function StatBox({ label, value, icon, bg }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-5 shadow-xs flex items-center justify-between gap-2 sm:gap-3">
      <div className="min-w-0">
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
          {label}
        </p>
        <p className="mt-1 sm:mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
          {value}
        </p>
      </div>
      <div
        className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${bg}`}
      >
        {icon}
      </div>
    </div>
  );
}
