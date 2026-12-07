export const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

/**
 * Extracts up to 10 digits for an Indian mobile number input, stripping non-digits
 * and handling pasted +91 / 91 / 0 prefixes cleanly.
 */
export function sanitizeMobileInput(rawValue) {
  let digits = String(rawValue || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function validateIndianMobile(digits) {
  if (!digits) {
    return { valid: false, message: "Mobile number is required." };
  }
  if (!/^\d+$/.test(digits)) {
    return { valid: false, message: "Only numbers (0-9) are allowed." };
  }
  if (!/^[6-9]/.test(digits)) {
    return {
      valid: false,
      message: "Indian mobile number must start with 6, 7, 8, or 9.",
    };
  }
  if (digits.length < 10) {
    return {
      valid: false,
      message: `Enter ${10 - digits.length} more digit${10 - digits.length === 1 ? "" : "s"} (${digits.length}/10).`,
    };
  }
  return { valid: true, message: "Valid 10-digit mobile number" };
}

export function formatDateTime(value) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}

export function formatDate(value) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}

export const STATUS_STYLES = {
  active:
    "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  completed:
    "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20",
  inactive: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20",
};

export function exportCustomersToCsv(
  customers,
  filename = "registered-customers.csv",
) {
  const headers = [
    "Customer Name",
    "Contact Number",
    "Ref Name",
    "Village",
    "Address",
    "Email",
    "Company",
    "Purpose",
    "Status",
    "Notes",
    "Added By",
    "Created At",
  ];

  const escapeCell = (val) => {
    const str = val == null ? "" : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = customers.map((c) => [
    c.name || "",
    c.phone || "",
    c.refName || "",
    c.village || "",
    c.address || "",
    c.email || "",
    c.company || "",
    c.purpose || "",
    c.status || "active",
    c.notes || "",
    c.createdBy?.name || c.createdBy?.email || "",
    c.createdAt ? new Date(c.createdAt).toISOString() : "",
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCell).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
