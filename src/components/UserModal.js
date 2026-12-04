"use client";

import { useState } from "react";
import { INDIAN_MOBILE_REGEX, sanitizeMobileInput, validateIndianMobile } from "@/lib/format";
import { useToast } from "./Toast";
import { EyeIcon, EyeOffIcon, PhoneIcon, XIcon } from "./Icons";

export function UserModal({
  open,
  roleLabel = "Admin",
  initialData = null,
  isSelf = false,
  onClose,
  onSubmit,
}) {
  if (!open) return null;

  return (
    <UserModalInner
      key={`${roleLabel}-${initialData?._id || "new"}`}
      roleLabel={roleLabel}
      initialData={initialData}
      isSelf={isSelf}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

function UserModalInner({ roleLabel, initialData, isSelf, onClose, onSubmit }) {
  const toast = useToast();
  const isEditing = Boolean(initialData?._id);

  const [name, setName] = useState(initialData?.name || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [phone, setPhone] = useState(() =>
    sanitizeMobileInput(initialData?.phone || "")
  );
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(
    initialData?.isActive !== undefined ? initialData.isActive : true
  );
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const phoneValidation = phone ? validateIndianMobile(phone) : { valid: true, message: "" };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim() || !email.trim()) {
      const msg = "Name and email are required.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (phone && !INDIAN_MOBILE_REGEX.test(phone)) {
      const msg = phoneValidation.message || "Enter a valid 10-digit Indian mobile number.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!isEditing && password.length < 6) {
      const msg = "Password must be at least 6 characters.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (isEditing && password && password.length < 6) {
      const msg = "New password must be at least 6 characters.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim(),
      phone: phone ? `+91 ${phone}` : "",
      isActive,
    };

    if (password) {
      payload.password = password;
    }

    setSaving(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      const msg = err.message || `Failed to save ${roleLabel.toLowerCase()}.`;
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-900">
              {isEditing ? `Update ${roleLabel}` : `Create New ${roleLabel}`}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditing
                ? `Modify ${roleLabel.toLowerCase()} account details and access status.`
                : `Add a new ${roleLabel.toLowerCase()} account to the portal.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Enter ${roleLabel.toLowerCase()} name`}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                {roleLabel} ID (Email) <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`${roleLabel.toLowerCase()}@company.com`}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Contact Number
              </label>
              <div className="flex">
                <span className="inline-flex items-center gap-1 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 select-none">
                  <PhoneIcon className="w-3.5 h-3.5 text-slate-500" />
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(sanitizeMobileInput(e.target.value))}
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
                  placeholder="9876543210"
                  className="w-full rounded-r-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              {phone && !phoneValidation.valid && (
                <p className="mt-1 text-[11px] text-amber-700 font-medium">
                  {phoneValidation.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Password{" "}
              {isEditing ? (
                <span className="text-xs font-normal text-slate-400">
                  (Leave blank to keep existing password)
                </span>
              ) : (
                <span className="text-rose-500">*</span>
              )}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required={!isEditing}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEditing ? "••••••••" : "Minimum 6 characters"}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOffIcon className="w-4 h-4" />
                ) : (
                  <EyeIcon className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-800">Account Active</p>
              <p className="text-xs text-slate-500">
                {isSelf
                  ? "You cannot deactivate your own currently signed-in admin account."
                  : `Inactive ${roleLabel.toLowerCase()}s cannot log in.`}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={isActive}
                disabled={isSelf}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-500/30 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600 peer-disabled:opacity-50" />
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-slate-100">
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
              disabled={saving}
              className="w-full sm:w-auto rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? `Update ${roleLabel}`
                  : `Create ${roleLabel}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
