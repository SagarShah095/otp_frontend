"use client";

import { formatDateTime, STATUS_STYLES } from "@/lib/format";
import { MapPinIcon, PhoneIcon, XIcon } from "./Icons";

export function CustomerDetailModal({ customer, onClose, onEdit }) {
  if (!customer) return null;

  const badgeStyle = STATUS_STYLES[customer.status] || STATUS_STYLES.active;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto">
      <div className="w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="flex items-start justify-between border-b border-slate-100 px-4 sm:px-6 py-4 sm:py-5 bg-slate-50/70 shrink-0">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                {customer.name}
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badgeStyle}`}
              >
                {customer.status || "active"}
              </span>
              {customer.otpVerified && (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                  OTP Verified
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
              <a
                href={`tel:${customer.phone}`}
                className="inline-flex items-center gap-1 hover:text-indigo-600"
              >
                <PhoneIcon className="w-3.5 h-3.5 text-slate-400" />
                {customer.phone}
              </a>
              {(customer.village || customer.city) && (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="w-3.5 h-3.5 text-slate-400" />
                  {customer.village || customer.city}
                </span>
              )}
            </div>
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

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <DetailItem label="Customer Name" value={customer.name} />
            <DetailItem label="Contact Number" value={customer.phone} />
            <DetailItem label="Ref Name" value={customer.refName} />
            <DetailItem label="Village / City" value={customer.village || customer.city} />
            <DetailItem label="Email" value={customer.email} />
            <DetailItem label="Company / Shop" value={customer.company} />
            <DetailItem label="Purpose" value={customer.purpose} />
            <DetailItem label="Address" value={customer.address} />
            {customer.registrationId && (
              <DetailItem label="Registration ID" value={customer.registrationId} />
            )}
          </div>

          {customer.notes && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-1">
                Notes / Remarks
              </p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">
                {customer.notes}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div>
              <span className="text-slate-400 block">Registered By</span>
              <span className="font-medium text-slate-800">
                {customer.createdBy?.name ||
                  (customer.registrationSource === "otp-self"
                    ? "Self (OTP Verified)"
                    : "Unknown")}{" "}
                {customer.createdBy?.role ? `(${customer.createdBy.role})` : ""}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Created At</span>
              <span className="font-medium text-slate-800">
                {formatDateTime(customer.createdAt)}
              </span>
            </div>
            {customer.updatedBy && (
              <div>
                <span className="text-slate-400 block">Last Updated By</span>
                <span className="font-medium text-slate-800">
                  {customer.updatedBy.name}
                </span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block">Last Updated</span>
              <span className="font-medium text-slate-800">
                {formatDateTime(customer.updatedAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-4 sm:px-6 py-4 shrink-0">
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(customer);
              }}
              className="w-full sm:w-auto rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              Edit Record
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/50 px-3.5 py-2.5">
      <span className="block text-xs font-medium text-slate-400">{label}</span>
      <span className="mt-0.5 block text-sm font-medium text-slate-800 break-words">
        {value || "—"}
      </span>
    </div>
  );
}
