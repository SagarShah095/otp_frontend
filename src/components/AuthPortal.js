"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "./Toast";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  EyeIcon,
  EyeOffIcon,
  ShieldIcon,
  UsersIcon,
} from "./Icons";

export function AuthPortal() {
  const router = useRouter();
  const { user, loading, login, logout } = useAuth();
  const toast = useToast();

  const [portalSide, setPortalSide] = useState("admin"); // 'admin' | 'employee'
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.role === "admin" ? "/admin" : "/employee");
    }
  }, [loading, user, router]);

  const switchPortal = (side) => {
    setPortalSide(side);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      const msg = "Please enter your ID (email) and password.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        email: email.trim(),
        password,
      });

      if (portalSide === "admin" && loggedInUser.role !== "admin") {
        logout();
        const msg =
          "This account belongs to an Employee. Please switch to the Employee Side tab to sign in.";
        setError(msg);
        toast.error(msg);
        return;
      }

      if (portalSide === "employee" && loggedInUser.role !== "employee") {
        logout();
        const msg =
          "This account belongs to an Admin. Please switch to the Admin Side tab to sign in.";
        setError(msg);
        toast.error(msg);
        return;
      }

      toast.success(
        `Welcome back, ${loggedInUser.name}! Opening ${loggedInUser.role} portal...`
      );
      router.replace(loggedInUser.role === "admin" ? "/admin" : "/employee");
    } catch (err) {
      const msg =
        err.message || "Authentication failed. Please check your credentials.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium">
            {user ? `Opening ${user.role} workspace...` : "Checking session..."}
          </p>
        </div>
      </div>
    );
  }

  const isAdminSide = portalSide === "admin";

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50">
      {/* Left Brand / Overview Panel */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col justify-between bg-slate-900 text-white p-10 xl:p-14 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-indigo-200">
            <ClipboardListIcon className="w-4 h-4 text-indigo-300" />
            Customer Register Management System
          </div>

          <h1 className="mt-8 text-3xl xl:text-4xl font-bold tracking-tight leading-tight text-white">
            Unified Portal for{" "}
            <span className="text-indigo-400">Admins</span> &{" "}
            <span className="text-emerald-400">Employees</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm xl:text-base text-slate-300 leading-relaxed">
            Manage your team, track total employees, administer admin accounts,
            and maintain complete registered customer records with contact
            numbers, reference names, and village details in one place.
          </p>
        </div>

        <div className="relative z-10 space-y-4 my-10">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xs">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                <ShieldIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Admin Side (`/admin`)
                </h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  View total employees, create/update/delete Admin and Employee
                  accounts, and monitor or manage all registered customer data.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-xs">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                <UsersIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Employee Side (`/employee`)
                </h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  Register new customers with or without OTP verification,
                  including Customer Name, Contact Number, Ref Name, and Village.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
            Role-based JWT security
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircleIcon className="w-4 h-4 text-emerald-400" />
            Real-time customer register
          </span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="lg:col-span-7 xl:col-span-6 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile Header */}
          <div className="lg:hidden mb-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-100">
              <ClipboardListIcon className="w-4 h-4" />
              Customer Register System
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 overflow-hidden">
            {/* Portal Switcher: Admin Side vs Employee Side */}
            <div className="p-2 bg-slate-100/80 border-b border-slate-200 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => switchPortal("admin")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition-all ${
                  isAdminSide
                    ? "bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ShieldIcon className="w-4 h-4" />
                Admin Side
              </button>
              <button
                type="button"
                onClick={() => switchPortal("employee")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition-all ${
                  !isAdminSide
                    ? "bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UsersIcon className="w-4 h-4" />
                Employee Side
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isAdminSide
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {isAdminSide ? "Admin Portal" : "Employee Portal"}
                </span>
                <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                  {isAdminSide ? "Admin Sign In" : "Employee Sign In"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {isAdminSide
                    ? "Enter your Admin ID & password to open /admin."
                    : "Enter your Employee ID & password to open /employee."}
                </p>
              </div>

              {error && (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                  <AlertCircleIcon className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {isAdminSide ? "Admin ID (Email)" : "Employee ID (Email)"}{" "}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      isAdminSide ? "admin@example.com" : "employee@example.com"
                    }
                    className={`w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                      isAdminSide
                        ? "focus:border-indigo-500 focus:ring-indigo-500/20"
                        : "focus:border-emerald-500 focus:ring-emerald-500/20"
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                        isAdminSide
                          ? "focus:border-indigo-500 focus:ring-indigo-500/20"
                          : "focus:border-emerald-500 focus:ring-emerald-500/20"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOffIcon className="w-4 h-4" />
                      ) : (
                        <EyeIcon className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors disabled:opacity-60 ${
                    isAdminSide
                      ? "bg-indigo-600 hover:bg-indigo-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {submitting ? (
                    <span>Please wait...</span>
                  ) : (
                    <>
                      <span>
                        {isAdminSide
                          ? "Login to Admin Portal"
                          : "Login to Employee Portal"}
                      </span>
                      <ArrowRightIcon className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {!isAdminSide && (
                <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                  <p className="text-xs text-slate-500">
                    Employee accounts are provisioned by your Administrator. Contact
                    your Admin if you need credentials.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
