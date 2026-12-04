"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertCircleIcon, CheckCircleIcon, XIcon } from "./Icons";

const ToastContext = createContext(null);

export function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === "error";
  const isInfo = toast.type === "info";

  return (
    <div className="fixed top-3 left-3 right-3 sm:top-5 sm:left-auto sm:right-5 z-[70] sm:max-w-sm sm:w-full pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-xl backdrop-blur-md transition-all ${
          isError
            ? "border-rose-200 bg-rose-50/95 text-rose-900"
            : isInfo
              ? "border-indigo-200 bg-indigo-50/95 text-indigo-900"
              : "border-emerald-200 bg-emerald-50/95 text-emerald-900"
        }`}
      >
        <div className="mt-0.5 shrink-0">
          {isError ? (
            <AlertCircleIcon className="w-5 h-5 text-rose-600" />
          ) : isInfo ? (
            <AlertCircleIcon className="w-5 h-5 text-indigo-600" />
          ) : (
            <CheckCircleIcon className="w-5 h-5 text-emerald-600" />
          )}
        </div>
        <div className="flex-1 text-sm font-medium leading-snug break-words">
          {toast.message}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-1.5 -mr-1 -mt-1 text-slate-500 hover:bg-black/5 hover:text-slate-800 transition-colors"
          aria-label="Close notification"
        >
          <XIcon className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message, type = "success") => {
    if (!message) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ id: Date.now(), message, type });
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <ToastContext.Provider
      value={{
        showToast,
        success: (msg) => showToast(msg, "success"),
        error: (msg) => showToast(msg, "error"),
        info: (msg) => showToast(msg, "info"),
        dismiss,
      }}
    >
      {children}
      <Toast toast={toast} onClose={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
