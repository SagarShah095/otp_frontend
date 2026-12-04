"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { INDIAN_MOBILE_REGEX, sanitizeMobileInput, validateIndianMobile } from "@/lib/format";
import { useToast } from "./Toast";
import { EyeIcon, EyeOffIcon, PhoneIcon, XIcon } from "./Icons";

export function ProfileModal({ open, onClose, onSaved }) {
  const { user, updateProfile } = useAuth();
  if (!open || !user) return null;

  return (
    <ProfileModalInner
      key={user._id || user.email}
      user={user}
      updateProfile={updateProfile}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ProfileModalInner({ user, updateProfile, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(() => sanitizeMobileInput(user.phone || ""));
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const phoneValidation = phone ? validateIndianMobile(phone) : { valid: true, message: "" };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      const msg = "Name is required.";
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

    if (password && password.length < 6) {
      const msg = "New password must be at least 6 characters.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone ? `+91 ${phone}` : "",
    };
    if (password) payload.password = password;

    setSaving(true);
    try {
      await updateProfile(payload);
      if (onSaved) onSaved("Profile updated successfully.");
      onClose();
    } catch (err) {
      const msg = err.message || "Failed to update profile.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-4 shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-900">My Profile</h3>
            <p className="text-xs text-slate-500 mt-0.5 break-all">
              Signed in as{" "}
              <span className="font-medium text-slate-700">{user.email}</span> (
              {user.role})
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
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="w-full rounded-r-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-base sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            {phone && !phoneValidation.valid && (
              <p className="mt-1 text-[11px] text-amber-700 font-medium">
                {phoneValidation.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              New Password{" "}
              <span className="text-xs font-normal text-slate-400">
                (Optional)
              </span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-base sm:text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
              className="w-full sm:w-auto rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
