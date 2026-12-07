"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { adminApi, customerApi, employeeApi } from "@/lib/api";
import {
  exportCustomersToExcel,
  formatDate,
  STATUS_STYLES,
} from "@/lib/format";
import {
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
  ShieldIcon,
  TrashIcon,
  UserCheckIcon,
  UserCogIcon,
  UserPlusIcon,
  UsersIcon,
} from "@/components/Icons";
import { useToast } from "@/components/Toast";
import { ConfirmModal } from "@/components/ConfirmModal";
import { UserModal } from "@/components/UserModal";
import { CustomerModal } from "@/components/CustomerModal";
import { CustomerDetailModal } from "@/components/CustomerDetailModal";
import { ProfileModal } from "@/components/ProfileModal";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();

  // Tabs: 'customers' | 'admins' | 'employees'
  const [activeTab, setActiveTab] = useState("customers");

  // Summary counts & stats
  const [stats, setStats] = useState({
    totalCustomers: 0,
    byStatus: {},
    byEmployee: [],
  });
  const [totalEmployeesCount, setTotalEmployeesCount] = useState(0);
  const [activeEmployeesCount, setActiveEmployeesCount] = useState(0);
  const [totalAdminsCount, setTotalAdminsCount] = useState(0);
  const [employeeFilterOptions, setEmployeeFilterOptions] = useState([]);

  // Registered Customers state
  const [customers, setCustomers] = useState([]);
  const [customerPagination, setCustomerPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerStatusFilter, setCustomerStatusFilter] = useState("");
  const [customerCreatedByFilter, setCustomerCreatedByFilter] = useState("");
  const [customerPage, setCustomerPage] = useState(1);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  // Admins list state
  const [admins, setAdmins] = useState([]);
  const [adminPagination, setAdminPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [adminSearch, setAdminSearch] = useState("");
  const [adminActiveFilter, setAdminActiveFilter] = useState("");
  const [adminPage, setAdminPage] = useState(1);
  const [adminsLoading, setAdminsLoading] = useState(false);

  // Employees list state
  const [employees, setEmployees] = useState([]);
  const [employeePagination, setEmployeePagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeActiveFilter, setEmployeeActiveFilter] = useState("");
  const [employeePage, setEmployeePage] = useState(1);
  const [employeesLoading, setEmployeesLoading] = useState(false);

  // Modals state
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);

  const [userModalState, setUserModalState] = useState({
    open: false,
    role: "admin", // 'admin' | 'employee'
    initialData: null,
  });

  const [confirmState, setConfirmState] = useState({
    open: false,
    title: "",
    message: "",
    onConfirm: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Route protection
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/employee");
    }
  }, [loading, user, router]);

  // Fetch global summary KPIs
  const fetchSummary = useCallback(async () => {
    try {
      const [statsRes, empAllRes, empActiveRes, adminRes] = await Promise.all([
        customerApi.stats(),
        employeeApi.list({ limit: 100, page: 1 }),
        employeeApi.list({ limit: 1, page: 1, isActive: "true" }),
        adminApi.list({ limit: 1, page: 1 }),
      ]);

      setStats(
        statsRes.data || { totalCustomers: 0, byStatus: {}, byEmployee: [] },
      );
      setTotalEmployeesCount(
        empAllRes.pagination?.total ?? empAllRes.data?.length ?? 0,
      );
      setActiveEmployeesCount(empActiveRes.pagination?.total ?? 0);
      setTotalAdminsCount(adminRes.pagination?.total ?? 0);
      setEmployeeFilterOptions(empAllRes.data || []);
    } catch (err) {
      showToast(err.message || "Failed to load dashboard overview.", "error");
    }
  }, [showToast]);

  const fetchCustomers = useCallback(async () => {
    setCustomersLoading(true);
    try {
      const res = await customerApi.list({
        page: customerPage,
        limit: 12,
        search: customerSearch.trim() || undefined,
        status: customerStatusFilter || undefined,
        createdBy: customerCreatedByFilter || undefined,
      });
      setCustomers(res.data || []);
      setCustomerPagination(
        res.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 },
      );
    } catch (err) {
      showToast(err.message || "Failed to load registered customers.", "error");
    } finally {
      setCustomersLoading(false);
    }
  }, [
    customerPage,
    customerSearch,
    customerStatusFilter,
    customerCreatedByFilter,
    showToast,
  ]);

  const fetchAdmins = useCallback(async () => {
    setAdminsLoading(true);
    try {
      const res = await adminApi.list({
        page: adminPage,
        limit: 20,
        search: adminSearch.trim() || undefined,
        isActive: adminActiveFilter !== "" ? adminActiveFilter : undefined,
      });
      setAdmins(res.data || []);
      setAdminPagination(
        res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
      );
    } catch (err) {
      showToast(err.message || "Failed to load admins.", "error");
    } finally {
      setAdminsLoading(false);
    }
  }, [adminPage, adminSearch, adminActiveFilter, showToast]);

  const fetchEmployees = useCallback(async () => {
    setEmployeesLoading(true);
    try {
      const res = await employeeApi.list({
        page: employeePage,
        limit: 20,
        search: employeeSearch.trim() || undefined,
        isActive:
          employeeActiveFilter !== "" ? employeeActiveFilter : undefined,
      });
      setEmployees(res.data || []);
      setEmployeePagination(
        res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
      );
    } catch (err) {
      showToast(err.message || "Failed to load employees.", "error");
    } finally {
      setEmployeesLoading(false);
    }
  }, [employeePage, employeeSearch, employeeActiveFilter, showToast]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchSummary();
    });
    return () => {
      active = false;
    };
  }, [user, fetchSummary]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchCustomers();
    });
    return () => {
      active = false;
    };
  }, [user, fetchCustomers]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchAdmins();
    });
    return () => {
      active = false;
    };
  }, [user, fetchAdmins]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchEmployees();
    });
    return () => {
      active = false;
    };
  }, [user, fetchEmployees]);

  const handleRefreshAll = () => {
    fetchSummary();
    fetchCustomers();
    fetchAdmins();
    fetchEmployees();
    showToast("Dashboard refreshed.");
  };

  // Customer CRUD handlers
  const handleSaveCustomer = async (payload) => {
    if (editingCustomer?._id) {
      await customerApi.update(editingCustomer._id, payload);
      showToast("Customer record updated successfully.");
    } else {
      await customerApi.create(payload);
      showToast(
        payload.withOtp
          ? "Customer registered and OTP verified successfully."
          : "Customer registered successfully.",
      );
    }
    await Promise.all([fetchCustomers(), fetchSummary()]);
  };

  const requestDeleteCustomer = (customer) => {
    setConfirmState({
      open: true,
      title: "Delete Registered Customer",
      message: `Are you sure you want to delete "${customer.name}" (${customer.phone})? This action cannot be undone.`,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await customerApi.remove(customer._id);
          showToast("Customer record deleted.");
          setConfirmState((prev) => ({ ...prev, open: false }));
          await Promise.all([fetchCustomers(), fetchSummary()]);
        } catch (err) {
          showToast(err.message || "Failed to delete customer.", "error");
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  // Admin & Employee CRUD handlers
  const handleSaveUser = async (payload) => {
    const isAdminRole = userModalState.role === "admin";
    const api = isAdminRole ? adminApi : employeeApi;
    const label = isAdminRole ? "Admin" : "Employee";

    if (userModalState.initialData?._id) {
      await api.update(userModalState.initialData._id, payload);
      showToast(`${label} updated successfully.`);
    } else {
      await api.create(payload);
      showToast(`${label} created successfully.`);
    }

    await Promise.all([
      fetchSummary(),
      isAdminRole ? fetchAdmins() : fetchEmployees(),
    ]);
  };

  const requestDeleteUser = (targetUser, role) => {
    const isAdminRole = role === "admin";
    const label = isAdminRole ? "Admin" : "Employee";
    const api = isAdminRole ? adminApi : employeeApi;

    setConfirmState({
      open: true,
      title: `Delete ${label}`,
      message: `Are you sure you want to permanently delete ${label.toLowerCase()} "${targetUser.name}" (${targetUser.email})?`,
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await api.remove(targetUser._id);
          showToast(`${label} deleted successfully.`);
          setConfirmState((prev) => ({ ...prev, open: false }));
          await Promise.all([
            fetchSummary(),
            isAdminRole ? fetchAdmins() : fetchEmployees(),
          ]);
        } catch (err) {
          showToast(
            err.message || `Failed to delete ${label.toLowerCase()}.`,
            "error",
          );
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleToggleUserStatus = async (targetUser, role) => {
    const isAdminRole = role === "admin";
    const api = isAdminRole ? adminApi : employeeApi;
    try {
      await api.update(targetUser._id, { isActive: !targetUser.isActive });
      showToast(
        `${targetUser.name} marked as ${!targetUser.isActive ? "Active" : "Inactive"}.`,
      );
      await Promise.all([
        fetchSummary(),
        isAdminRole ? fetchAdmins() : fetchEmployees(),
      ]);
    } catch (err) {
      showToast(err.message || "Failed to update status.", "error");
    }
  };

  const handleExportCustomers = async () => {
    if (exportingCsv) return;
    setExportingCsv(true);
    try {
      const allCustomers = await customerApi.listAll({
        search: customerSearch.trim() || undefined,
        status: customerStatusFilter || undefined,
        createdBy: customerCreatedByFilter || undefined,
      });
      if (allCustomers.length === 0) {
        showToast("No customer records to export.", "error");
        return;
      }
      await exportCustomersToExcel(
        allCustomers,
        "all-registered-customers.xlsx",
      );
      showToast(`Exported ${allCustomers.length} customer records to Excel.`);
    } catch (err) {
      showToast(err.message || "Failed to export Excel.", "error");
    } finally {
      setExportingCsv(false);
    }
  };

  // Map employee ID -> customer count from stats.byEmployee
  const entryCountByUserId = {};
  (stats.byEmployee || []).forEach((item) => {
    if (item.userId) {
      entryCountByUserId[String(item.userId)] = item.count;
    }
  });

  if (loading || !user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium">Loading Admin Console...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <ShieldIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                  Admin Console
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                  /admin
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block truncate">
                Manage admins, employees, and all registered customer data
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRefreshAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2 sm:px-3 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshIcon className="w-4 h-4 text-slate-500" />
              <span className="hidden md:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 sm:px-3 sm:py-1.5 text-left hover:bg-slate-100 transition-colors"
              aria-label="Open profile"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white uppercase">
                {user.name?.charAt(0) || "A"}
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-2 sm:px-3 sm:py-2 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
              aria-label="Logout"
            >
              <LogOutIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Top KPI Cards — 2x2 on mobile, 4 across on desktop */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KpiCard
            title="Total Employees"
            value={totalEmployeesCount}
            subtitle={`${activeEmployeesCount} active`}
            icon={<UsersIcon className="w-5 h-5 text-emerald-600" />}
            iconBg="bg-emerald-50"
            onClick={() => setActiveTab("employees")}
            highlight
          />
          <KpiCard
            title="Registered Data"
            value={stats.totalCustomers ?? 0}
            subtitle={`${stats.byStatus?.active ?? 0} active · ${stats.byStatus?.pending ?? 0} pending`}
            icon={<ClipboardListIcon className="w-5 h-5 text-indigo-600" />}
            iconBg="bg-indigo-50"
            onClick={() => setActiveTab("customers")}
          />
          <KpiCard
            title="Total Admins"
            value={totalAdminsCount}
            subtitle="Administrators"
            icon={<UserCogIcon className="w-5 h-5 text-violet-600" />}
            iconBg="bg-violet-50"
            onClick={() => setActiveTab("admins")}
          />
          <KpiCard
            title="Completed"
            value={stats.byStatus?.completed ?? 0}
            subtitle={`${stats.byStatus?.inactive ?? 0} inactive`}
            icon={<UserCheckIcon className="w-5 h-5 text-sky-600" />}
            iconBg="bg-sky-50"
            onClick={() => {
              setActiveTab("customers");
              setCustomerStatusFilter("completed");
              setCustomerPage(1);
            }}
          />
        </section>

        {/* Section Tabs + Contextual Primary Action */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <nav className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <TabButton
              active={activeTab === "customers"}
              onClick={() => setActiveTab("customers")}
              icon={<ClipboardListIcon className="w-4 h-4 shrink-0" />}
              label="Registered Data"
              count={stats.totalCustomers ?? 0}
            />
            <TabButton
              active={activeTab === "admins"}
              onClick={() => setActiveTab("admins")}
              icon={<ShieldIcon className="w-4 h-4 shrink-0" />}
              label="Admins"
              count={totalAdminsCount}
            />
            <TabButton
              active={activeTab === "employees"}
              onClick={() => setActiveTab("employees")}
              icon={<UsersIcon className="w-4 h-4 shrink-0" />}
              label="Employees"
              count={totalEmployeesCount}
            />
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "customers" && (
              <>
                <button
                  type="button"
                  onClick={handleExportCustomers}
                  disabled={exportingCsv}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 sm:py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed shadow-2xs"
                >
                  <DownloadIcon className="w-4 h-4 text-slate-500" />
                  {exportingCsv ? "Exporting..." : "Export Excel"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCustomer(null);
                    setCustomerModalOpen(true);
                  }}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
                >
                  <PlusIcon className="w-4 h-4" />
                  Add Customer
                </button>
              </>
            )}

            {activeTab === "admins" && (
              <button
                type="button"
                onClick={() =>
                  setUserModalState({
                    open: true,
                    role: "admin",
                    initialData: null,
                  })
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 sm:py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
              >
                <UserPlusIcon className="w-4 h-4" />
                Create Admin
              </button>
            )}

            {activeTab === "employees" && (
              <button
                type="button"
                onClick={() =>
                  setUserModalState({
                    open: true,
                    role: "employee",
                    initialData: null,
                  })
                }
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 sm:py-2 text-sm font-semibold text-white hover:bg-emerald-700 shadow-xs"
              >
                <UserPlusIcon className="w-4 h-4" />
                Create Employee
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: ALL REGISTERED CUSTOMER DATA */}
        {activeTab === "customers" && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            {/* Search & Filters Bar */}
            <div className="p-3.5 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between bg-slate-50/50">
              <div className="relative flex-1 lg:max-w-md">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => {
                    setCustomerSearch(e.target.value);
                    setCustomerPage(1);
                  }}
                  placeholder="Search name, contact, ref name, village..."
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                <select
                  value={customerStatusFilter}
                  onChange={(e) => {
                    setCustomerStatusFilter(e.target.value);
                    setCustomerPage(1);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 sm:py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="inactive">Inactive</option>
                </select>

                <select
                  value={customerCreatedByFilter}
                  onChange={(e) => {
                    setCustomerCreatedByFilter(e.target.value);
                    setCustomerPage(1);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 sm:py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none sm:max-w-[220px]"
                >
                  <option value="">All Employees</option>
                  {employeeFilterOptions.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name}
                    </option>
                  ))}
                </select>

                {(customerSearch ||
                  customerStatusFilter ||
                  customerCreatedByFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerSearch("");
                      setCustomerStatusFilter("");
                      setCustomerCreatedByFilter("");
                      setCustomerPage(1);
                    }}
                    className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {customersLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading registered customer data...
                </div>
              ) : customers.length === 0 ? (
                <div className="py-12 px-4 text-center">
                  <p className="text-sm font-medium text-slate-700">
                    No registered customer records found
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Tap &quot;Add Customer&quot; to register a new entry.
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
                          className="font-mono font-medium text-indigo-700"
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
                        <span className="text-slate-400 block">Added By</span>
                        <span className="font-medium text-slate-800">
                          {c.createdBy?.name ||
                            (c.registrationSource === "otp-self"
                              ? "Self (OTP)"
                              : "Unknown")}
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
                            setCustomerModalOpen(true);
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
                    <th className="py-3.5 px-4">Added By</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {customersLoading ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-12 text-center text-slate-500"
                      >
                        Loading registered customer data...
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-14 text-center">
                        <p className="text-sm font-medium text-slate-700">
                          No registered customer records found
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Click &quot;Add Customer&quot; to register a new entry
                          or adjust your search filters.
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
                          {c.refName || (
                            <span className="text-slate-400">—</span>
                          )}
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
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-slate-800">
                            {c.createdBy?.name ||
                              (c.registrationSource === "otp-self"
                                ? "Self (OTP Verified)"
                                : "Unknown")}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {formatDate(c.createdAt)}
                          </p>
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
                                setCustomerModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                              title="Edit customer"
                            >
                              <EditIcon className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => requestDeleteCustomer(c)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete customer"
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

            <PaginationBar
              pagination={customerPagination}
              onPageChange={setCustomerPage}
            />
          </section>
        )}

        {/* TAB 2: MANAGE ADMINS */}
        {activeTab === "admins" && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="p-3.5 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between bg-slate-50/50">
              <div className="relative flex-1 sm:max-w-md">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => {
                    setAdminSearch(e.target.value);
                    setAdminPage(1);
                  }}
                  placeholder="Search admins by name, email, or phone..."
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <select
                value={adminActiveFilter}
                onChange={(e) => {
                  setAdminActiveFilter(e.target.value);
                  setAdminPage(1);
                }}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 sm:py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">All Admin Statuses</option>
                <option value="true">Active Only</option>
                <option value="false">Inactive Only</option>
              </select>
            </div>

            {/* Mobile Admin Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {adminsLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading admins...
                </div>
              ) : admins.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No admin accounts found.
                </div>
              ) : (
                admins.map((adm) => {
                  const isSelf = String(adm._id) === String(user._id);
                  return (
                    <div key={adm._id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 uppercase">
                            {adm.name?.charAt(0) || "A"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {adm.name}
                              {isSelf && (
                                <span className="ml-2 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs font-mono text-slate-500 truncate">
                              {adm.email}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleUserStatus(adm, "admin")}
                          className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            adm.isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                              : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20"
                          }`}
                        >
                          {adm.isActive ? "Active" : "Inactive"}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{adm.phone || "No phone"}</span>
                        <span>Created {formatDate(adm.createdAt)}</span>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setUserModalState({
                              open: true,
                              role: "admin",
                              initialData: adm,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50"
                        >
                          <EditIcon className="w-3.5 h-3.5" />
                          Update
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => requestDeleteUser(adm, "admin")}
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 disabled:opacity-40"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Admin Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Admin Name</th>
                    <th className="py-3.5 px-4">Admin ID (Email)</th>
                    <th className="py-3.5 px-4">Contact Number</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Created</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {adminsLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-slate-500"
                      >
                        Loading admins...
                      </td>
                    </tr>
                  ) : admins.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-slate-500"
                      >
                        No admin accounts found.
                      </td>
                    </tr>
                  ) : (
                    admins.map((adm) => {
                      const isSelf = String(adm._id) === String(user._id);
                      return (
                        <tr
                          key={adm._id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 uppercase">
                                {adm.name?.charAt(0) || "A"}
                              </div>
                              <p className="font-semibold text-slate-900">
                                {adm.name}
                                {isSelf && (
                                  <span className="ml-2 inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                                    You
                                  </span>
                                )}
                              </p>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-mono text-xs sm:text-sm">
                            {adm.email}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {adm.phone || (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() =>
                                handleToggleUserStatus(adm, "admin")
                              }
                              title={
                                isSelf
                                  ? "Cannot deactivate your own account"
                                  : "Click to toggle active status"
                              }
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-opacity ${
                                adm.isActive
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                                  : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20"
                              } ${isSelf ? "cursor-not-allowed opacity-80" : "hover:opacity-80 cursor-pointer"}`}
                            >
                              {adm.isActive ? "Active" : "Inactive"}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500">
                            {formatDate(adm.createdAt)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setUserModalState({
                                    open: true,
                                    role: "admin",
                                    initialData: adm,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                              >
                                <EditIcon className="w-3.5 h-3.5" />
                                Update
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => requestDeleteUser(adm, "admin")}
                                title={
                                  isSelf
                                    ? "You cannot delete your own admin account"
                                    : "Delete admin"
                                }
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <TrashIcon className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              pagination={adminPagination}
              onPageChange={setAdminPage}
            />
          </section>
        )}

        {/* TAB 3: EMPLOYEES MANAGEMENT */}
        {activeTab === "employees" && (
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="p-3.5 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between bg-slate-50/50">
              <div className="relative flex-1 sm:max-w-md">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={employeeSearch}
                  onChange={(e) => {
                    setEmployeeSearch(e.target.value);
                    setEmployeePage(1);
                  }}
                  placeholder="Search employees by name, email, or phone..."
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2.5 sm:py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-semibold text-slate-600 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  Total Employees: {totalEmployeesCount}
                </span>
                <select
                  value={employeeActiveFilter}
                  onChange={(e) => {
                    setEmployeeActiveFilter(e.target.value);
                    setEmployeePage(1);
                  }}
                  className="flex-1 sm:flex-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 sm:py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="true">Active Only</option>
                  <option value="false">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* Mobile Employee Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {employeesLoading ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Loading employees...
                </div>
              ) : employees.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No employees found. Tap &quot;Create Employee&quot; to add
                  one.
                </div>
              ) : (
                employees.map((emp) => {
                  const count = entryCountByUserId[String(emp._id)] || 0;
                  return (
                    <div key={emp._id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-700 uppercase">
                            {emp.name?.charAt(0) || "E"}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {emp.name}
                            </p>
                            <p className="text-xs font-mono text-slate-500 truncate">
                              {emp.email}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleUserStatus(emp, "employee")
                          }
                          className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            emp.isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                              : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20"
                          }`}
                        >
                          {emp.isActive ? "Active" : "Inactive"}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{emp.phone || "No phone"}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomerCreatedByFilter(emp._id);
                            setCustomerPage(1);
                            setActiveTab("customers");
                          }}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700"
                        >
                          {count} {count === 1 ? "entry" : "entries"}
                        </button>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setUserModalState({
                              open: true,
                              role: "employee",
                              initialData: emp,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50"
                        >
                          <EditIcon className="w-3.5 h-3.5" />
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDeleteUser(emp, "employee")}
                          className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Employee Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Employee Name</th>
                    <th className="py-3.5 px-4">Employee ID (Email)</th>
                    <th className="py-3.5 px-4">Contact Number</th>
                    <th className="py-3.5 px-4">Registered Entries</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {employeesLoading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-slate-500"
                      >
                        Loading employees...
                      </td>
                    </tr>
                  ) : employees.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-slate-500"
                      >
                        No employees found. Click &quot;Create Employee&quot; to
                        add one.
                      </td>
                    </tr>
                  ) : (
                    employees.map((emp) => {
                      const count = entryCountByUserId[String(emp._id)] || 0;
                      return (
                        <tr
                          key={emp._id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-bold text-emerald-700 uppercase">
                                {emp.name?.charAt(0) || "E"}
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {emp.name}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Joined {formatDate(emp.createdAt)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-mono text-xs sm:text-sm">
                            {emp.email}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {emp.phone || (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerCreatedByFilter(emp._id);
                                setCustomerPage(1);
                                setActiveTab("customers");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                              title="View customer entries added by this employee"
                            >
                              {count} {count === 1 ? "entry" : "entries"}
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleUserStatus(emp, "employee")
                              }
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium cursor-pointer hover:opacity-80 ${
                                emp.isActive
                                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                                  : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20"
                              }`}
                            >
                              {emp.isActive ? "Active" : "Inactive"}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setUserModalState({
                                    open: true,
                                    role: "employee",
                                    initialData: emp,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                              >
                                <EditIcon className="w-3.5 h-3.5" />
                                Update
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  requestDeleteUser(emp, "employee")
                                }
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100"
                              >
                                <TrashIcon className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              pagination={employeePagination}
              onPageChange={setEmployeePage}
            />
          </section>
        )}
      </main>

      {/* Modals */}
      <CustomerModal
        open={customerModalOpen}
        initialData={editingCustomer}
        onClose={() => {
          setCustomerModalOpen(false);
          setEditingCustomer(null);
        }}
        onSubmit={handleSaveCustomer}
      />

      <CustomerDetailModal
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        onEdit={(c) => {
          setEditingCustomer(c);
          setCustomerModalOpen(true);
        }}
      />

      <UserModal
        open={userModalState.open}
        roleLabel={userModalState.role === "admin" ? "Admin" : "Employee"}
        initialData={userModalState.initialData}
        isSelf={
          userModalState.role === "admin" &&
          Boolean(userModalState.initialData?._id) &&
          String(userModalState.initialData._id) === String(user._id)
        }
        onClose={() =>
          setUserModalState({ open: false, role: "admin", initialData: null })
        }
        onSubmit={handleSaveUser}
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

function KpiCard({ title, value, subtitle, icon, iconBg, onClick, highlight }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl border p-3.5 sm:p-5 transition-all hover:shadow-md ${
        highlight
          ? "border-emerald-200 bg-gradient-to-br from-white to-emerald-50/40 shadow-xs"
          : "border-slate-200 bg-white shadow-xs"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <p className="mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
        >
          {icon}
        </div>
      </div>
      <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs text-slate-500 truncate">
        {subtitle}
      </p>
    </button>
  );
}

function TabButton({ active, onClick, icon, label, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 inline-flex items-center gap-1.5 sm:gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
        active
          ? "bg-slate-900 text-white shadow-xs"
          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      {icon}
      <span>{label}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
          active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function PaginationBar({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-4 sm:px-6 py-3.5 bg-slate-50/60 text-xs sm:text-sm">
      <p className="text-slate-600">
        Page{" "}
        <span className="font-semibold text-slate-900">{pagination.page}</span>{" "}
        of{" "}
        <span className="font-semibold text-slate-900">
          {pagination.totalPages}
        </span>{" "}
        <span className="hidden sm:inline">({pagination.total} total)</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
