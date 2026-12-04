"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { authApi } from "@/lib/api";
import {
  INDIAN_MOBILE_REGEX,
  sanitizeMobileInput,
  validateIndianMobile,
} from "@/lib/format";
import { useToast } from "./Toast";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  PhoneIcon,
  ShieldIcon,
  XIcon,
} from "./Icons";

const MSG91_SCRIPT_URL = "https://verify.msg91.com/otp-provider.js";
const MSG91_WIDGET_ID =
  process.env.NEXT_PUBLIC_MSG91_WIDGET_ID || "366c64695865303231383138";
const MSG91_TOKEN_AUTH = process.env.NEXT_PUBLIC_MSG91_TOKEN_AUTH || "";

const EMPTY_FORM = {
  name: "",
  phone: "",
  refName: "",
  village: "",
  address: "",
  email: "",
  company: "",
  purpose: "",
  status: "active",
  notes: "",
};

function buildInitialForm(initialData) {
  if (!initialData) return EMPTY_FORM;
  return {
    name: initialData.name || "",
    phone: sanitizeMobileInput(initialData.phone || ""),
    refName: initialData.refName || "",
    village: initialData.village || "",
    address: initialData.address || "",
    email: initialData.email || "",
    company: initialData.company || "",
    purpose: initialData.purpose || "",
    status: initialData.status || "active",
    notes: initialData.notes || "",
  };
}

function extractMsg91AccessToken(data) {
  if (!data) return "";
  if (typeof data === "string") return data.trim();
  if (typeof data === "object") {
    return (
      data.message ||
      data.accessToken ||
      data["access-token"] ||
      data.token ||
      data.data?.accessToken ||
      ""
    )
      .toString()
      .trim();
  }
  return "";
}

function extractMsg91Error(err) {
  if (!err) return "OTP verification failed or was cancelled.";
  if (typeof err === "string") return err;
  if (typeof err === "object") {
    return (
      err.message ||
      err.reason ||
      err.error ||
      "OTP verification failed. Please try again."
    );
  }
  return "OTP verification failed. Please try again.";
}

export function CustomerModal({ open, initialData = null, onClose, onSubmit }) {
  if (!open) return null;

  return (
    <CustomerModalInner
      key={initialData?._id || "new-customer"}
      initialData={initialData}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

function CustomerModalInner({ initialData, onClose, onSubmit }) {
  const toast = useToast();
  const isEditing = Boolean(initialData?._id);
  const [form, setForm] = useState(() => buildInitialForm(initialData));
  const [entryMode, setEntryMode] = useState("without-otp"); // 'with-otp' | 'without-otp'

  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [scriptError, setScriptError] = useState(false);
  const [otpStage, setOtpStage] = useState("idle"); // 'idle' | 'sending' | 'widget-open' | 'verifying-backend' | 'verified'
  const [verificationToken, setVerificationToken] = useState("");
  const [verifiedMobile, setVerifiedMobile] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [otpInfo, setOtpInfo] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const normalized10 = form.phone;
  const isWithOtp = !isEditing && entryMode === "with-otp";
  const mobileCheck = validateIndianMobile(normalized10);
  const isMobileValid = INDIAN_MOBILE_REGEX.test(normalized10);
  const isOtpVerified =
    otpStage === "verified" &&
    Boolean(verificationToken) &&
    verifiedMobile === normalized10;

  const mobileRef = useRef(normalized10);

  useEffect(() => {
    mobileRef.current = normalized10;
  }, [normalized10]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      typeof window.initSendOTP === "function"
    ) {
      Promise.resolve().then(() => setScriptLoaded(true));
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handlePhoneChange = (rawVal) => {
    setError("");
    setOtpInfo("");
    const digits = sanitizeMobileInput(rawVal);
    updateField("phone", digits);
    if (digits !== verifiedMobile) {
      setVerificationToken("");
      setVerifiedMobile("");
      setOtpStage("idle");
    }
  };

  const handleModeChange = (mode) => {
    setEntryMode(mode);
    setError("");
    setOtpInfo("");
    if (mode === "with-otp" && form.phone !== verifiedMobile) {
      setVerificationToken("");
      setVerifiedMobile("");
      setOtpStage("idle");
    }
  };

  const handleSendOtp = async () => {
    setError("");
    setOtpInfo("");

    if (!form.name.trim() || form.name.trim().length < 2) {
      const msg = "Please enter Customer Name (at least 2 characters) first.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!isMobileValid) {
      const msg =
        "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!MSG91_WIDGET_ID || !MSG91_TOKEN_AUTH) {
      const msg =
        "MSG91 Widget configuration is incomplete. Please set NEXT_PUBLIC_MSG91_TOKEN_AUTH in otp-frontend/.env.local.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (
      typeof window === "undefined" ||
      typeof window.initSendOTP !== "function"
    ) {
      const msg = scriptError
        ? "Failed to load MSG91 OTP Widget script. Check your internet connection and retry."
        : "MSG91 OTP Widget is still loading. Please try again in a moment.";
      setError(msg);
      toast.error(msg);
      return;
    }

    setOtpStage("sending");
    try {
      const preflight = await authApi.sendOtp(normalized10);
      if (preflight.cooldownSeconds) {
        setCooldown(preflight.cooldownSeconds);
      }

      setOtpStage("widget-open");
      toast.info("OTP widget opened. Enter the OTP sent to +91 " + normalized10);

      window.initSendOTP({
        widgetId: MSG91_WIDGET_ID,
        tokenAuth: MSG91_TOKEN_AUTH,
        identifier: preflight.identifier || `91${normalized10}`,
        exposeMethods: false,
        success: async (data) => {
          const accessToken = extractMsg91AccessToken(data);
          if (!accessToken) {
            setOtpStage("idle");
            const msg =
              "MSG91 did not return a valid verification token. Please try again.";
            setError(msg);
            toast.error(msg);
            return;
          }

          setOtpStage("verifying-backend");
          try {
            const verifyRes = await authApi.verifyOtp({
              mobile: mobileRef.current,
              accessToken,
            });
            setVerificationToken(verifyRes.verificationToken);
            setVerifiedMobile(verifyRes.mobile);
            setOtpStage("verified");
            setError("");
            setOtpInfo(
              "Mobile number verified via MSG91. Click Register Verified Customer to save."
            );
            toast.success("Mobile number verified successfully!");
          } catch (verifyErr) {
            setOtpStage("idle");
            setVerificationToken("");
            setVerifiedMobile("");
            const msg =
              verifyErr.message ||
              "Backend OTP verification failed. Please try again.";
            setError(msg);
            toast.error(msg);
          }
        },
        failure: (widgetErr) => {
          setOtpStage("idle");
          const msg = extractMsg91Error(widgetErr);
          setError(msg);
          toast.error(msg);
        },
      });
    } catch (err) {
      setOtpStage("idle");
      const msg = err.message || "Unable to initiate OTP verification.";
      setError(msg);
      toast.error(msg);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || form.name.trim().length < 2) {
      const msg = "Customer name must be at least 2 characters.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!isMobileValid) {
      const msg = mobileCheck.valid
        ? "Please enter a valid 10-digit Indian mobile number."
        : mobileCheck.message;
      setError(msg);
      toast.error(msg);
      return;
    }

    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (isWithOtp && !isOtpVerified) {
      const msg =
        "Please verify the customer's mobile number via OTP or switch to Without OTP mode.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const payload = {
      name: form.name.trim(),
      phone: normalized10,
      refName: form.refName.trim(),
      village: form.village.trim(),
      address: form.address.trim(),
      email: form.email.trim(),
      company: form.company.trim(),
      purpose: form.purpose.trim(),
      status: form.status,
      notes: form.notes.trim(),
      ...(!isEditing
        ? isWithOtp
          ? { withOtp: true, verificationToken }
          : { withOtp: false }
        : {}),
    };

    setSaving(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      const msg = err.message || "Failed to save customer register entry.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Script
        src={MSG91_SCRIPT_URL}
        strategy="afterInteractive"
        onLoad={() => {
          setScriptLoaded(true);
          setScriptError(false);
        }}
        onError={() => {
          setScriptError(true);
        }}
      />

      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto">
        <div className="w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 bg-slate-50/60 shrink-0">
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                {isEditing
                  ? "Update Registered Customer"
                  : "Add Registered Customer Data"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEditing
                  ? "Update customer details, contact number, reference name, and village."
                  : "Choose With OTP or Without OTP and enter customer details."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
              aria-label="Close modal"
            >
              <XIcon className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1"
          >
            {/* Registration Mode Selector: With OTP vs Without OTP */}
            {!isEditing && (
              <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-1.5 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleModeChange("with-otp")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2.5 text-xs sm:text-sm font-semibold transition-all ${
                    entryMode === "with-otp"
                      ? "bg-white text-emerald-700 shadow-xs ring-1 ring-emerald-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ShieldIcon className="w-4 h-4 shrink-0" />
                  <span>With OTP</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange("without-otp")}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2.5 text-xs sm:text-sm font-semibold transition-all ${
                    entryMode === "without-otp"
                      ? "bg-white text-indigo-700 shadow-xs ring-1 ring-indigo-200"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>Without OTP</span>
                </button>
              </div>
            )}

            {isWithOtp && !MSG91_TOKEN_AUTH && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                Add{" "}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  NEXT_PUBLIC_MSG91_TOKEN_AUTH
                </code>{" "}
                in{" "}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  otp-frontend/.env.local
                </code>{" "}
                and{" "}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  MSG91_AUTH_KEY
                </code>{" "}
                in{" "}
                <code className="font-mono bg-amber-100 px-1 rounded">
                  Backend/.env
                </code>{" "}
                for live OTP verification.
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                <AlertCircleIcon className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {otpInfo && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                <CheckCircleIcon className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                <span>{otpInfo}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Customer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Rahulbhai Patel"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-slate-700">
                    Contact Number <span className="text-rose-500">*</span>
                  </label>
                  {isWithOtp && isOtpVerified && (
                    <button
                      type="button"
                      onClick={() => handlePhoneChange("")}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
                    >
                      Change
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <div className="relative flex flex-1">
                    <span className="inline-flex items-center gap-1 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 select-none">
                      <PhoneIcon className="w-3.5 h-3.5 text-slate-500" />
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      required
                      disabled={isWithOtp && isOtpVerified}
                      value={form.phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key.length === 1 &&
                          !/[0-9]/.test(e.key) &&
                          !e.ctrlKey &&
                          !e.metaKey &&
                          !e.altKey
                        ) {
                          e.preventDefault();
                        }
                      }}
                      placeholder="10-digit mobile number"
                      className={`w-full rounded-r-xl border bg-white px-3 py-2.5 font-mono text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:bg-slate-50 disabled:text-slate-600 ${
                        form.phone && !isMobileValid
                          ? "border-amber-400 focus:border-amber-500 focus:ring-amber-500/20"
                          : isMobileValid
                            ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/20"
                            : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
                      }`}
                    />
                  </div>

                  {isWithOtp && (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={
                        isOtpVerified ||
                        otpStage === "sending" ||
                        otpStage === "verifying-backend" ||
                        cooldown > 0
                      }
                      className={`shrink-0 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors disabled:opacity-55 ${
                        isOtpVerified
                          ? "bg-emerald-600"
                          : "bg-indigo-600 hover:bg-indigo-700"
                      }`}
                    >
                      {isOtpVerified
                        ? "Verified ✓"
                        : otpStage === "sending"
                          ? "Checking..."
                          : otpStage === "verifying-backend"
                            ? "Verifying..."
                            : cooldown > 0
                              ? `${cooldown}s`
                              : "Send OTP"}
                    </button>
                  )}
                </div>

                {/* Digits-only live validation hint */}
                <p
                  className={`mt-1 text-[11px] ${
                    !form.phone
                      ? "text-slate-400"
                      : isMobileValid
                        ? "text-emerald-700 font-medium"
                        : "text-amber-700 font-medium"
                  }`}
                >
                  {!form.phone
                    ? "Numbers only (10 digits, starts with 6–9)"
                    : isOtpVerified
                      ? `OTP Verified: +91 ${verifiedMobile}`
                      : mobileCheck.valid
                        ? isWithOtp && !scriptLoaded && !scriptError
                          ? "Valid number · Loading MSG91 Widget..."
                          : "Valid 10-digit Indian mobile ✓"
                        : mobileCheck.message}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Ref Name (Reference)
                </label>
                <input
                  type="text"
                  value={form.refName}
                  onChange={(e) => updateField("refName", e.target.value)}
                  placeholder="e.g. Maheshbhai Shah"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Village / City
                </label>
                <input
                  type="text"
                  value={form.village}
                  onChange={(e) => updateField("village", e.target.value)}
                  placeholder="e.g. Sanand"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Company / Shop Name
                </label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => updateField("company", e.target.value)}
                  placeholder="Optional business name"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Purpose / Work
                </label>
                <input
                  type="text"
                  value={form.purpose}
                  onChange={(e) => updateField("purpose", e.target.value)}
                  placeholder="e.g. New inquiry, Registration, Follow-up"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Full Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Street, landmark, taluka, district..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Notes / Remarks
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                placeholder="Any additional remarks or follow-up details..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || (isWithOtp && !isOtpVerified)}
                className={`w-full sm:w-auto rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-xs disabled:opacity-55 ${
                  isWithOtp
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {saving
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : isWithOtp
                      ? "Register Verified Customer"
                      : "Register Customer"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
