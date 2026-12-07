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

export async function exportCustomersToExcel(
  customers,
  filename = "registered-customers.xlsx",
) {
  const ExcelJSModule = await import("exceljs");
  const ExcelJS = ExcelJSModule.default || ExcelJSModule;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "OTP Registration System";
  workbook.created = new Date();

  const formatLocation = (c) => {
    const v = (c.village || "").trim();
    const city = (c.city || "").trim();
    if (v && city && v.toLowerCase() !== city.toLowerCase()) {
      return `${v}, ${city}`;
    }
    return v || city || "";
  };

  const formatAddedBy = (c) =>
    c.createdBy?.name ||
    c.createdBy?.email ||
    (c.registrationSource === "otp-self" ? "Self (OTP Verified)" : "");

  // Sheet 1: Vertical card layout (each field on its own row)
  const detailSheet = workbook.addWorksheet("Customer Records");
  detailSheet.columns = [
    { key: "field", width: 24 },
    { key: "value", width: 52 },
  ];

  const titleRow = detailSheet.addRow(["Registered Customer Records", ""]);
  detailSheet.mergeCells(`A${titleRow.number}:B${titleRow.number}`);
  titleRow.height = 28;
  titleRow.getCell(1).font = {
    bold: true,
    size: 13,
    color: { argb: "FFFFFFFF" },
  };
  titleRow.getCell(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4F46E5" },
  };
  titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "left" };

  const metaRow = detailSheet.addRow([
    `Total Records: ${customers.length}`,
    `Exported: ${formatDateTime(new Date())}`,
  ]);
  metaRow.height = 20;
  metaRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: "FF3730A3" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFEEF2FF" },
    };
    cell.alignment = { vertical: "middle" };
  });

  detailSheet.addRow([]);

  const thinBorder = {
    top: { style: "thin", color: { argb: "FFCBD5E1" } },
    left: { style: "thin", color: { argb: "FFCBD5E1" } },
    bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    right: { style: "thin", color: { argb: "FFCBD5E1" } },
  };

  customers.forEach((c, idx) => {
    const statusLabel = (c.status || "active").toUpperCase();
    const bannerText = c.otpVerified
      ? `${statusLabel} • OTP Verified`
      : statusLabel;

    const bannerRow = detailSheet.addRow([`Customer #${idx + 1}`, bannerText]);
    bannerRow.height = 22;
    bannerRow.eachCell((cell, colNumber) => {
      cell.font = {
        bold: true,
        size: 11,
        color: { argb: colNumber === 1 ? "FF1E293B" : "FF3730A3" },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE0E7FF" },
      };
      cell.alignment = { vertical: "middle" };
      cell.border = thinBorder;
    });

    const rows = [
      ["Customer Name", c.name || ""],
      ["Contact Number", String(c.phone || c.mobile || ""), true],
      ["Reference Name", c.refName || ""],
      ["City / Village", formatLocation(c)],
    ];

    if (c.address) rows.push(["Address", c.address]);
    if (c.email) rows.push(["Email", c.email]);
    if (c.company) rows.push(["Company / Shop", c.company]);
    if (c.purpose) rows.push(["Purpose", c.purpose]);
    if (c.notes) rows.push(["Notes", c.notes]);
    if (c.registrationId) rows.push(["Registration ID", c.registrationId]);

    const addedBy = formatAddedBy(c);
    if (addedBy) rows.push(["Added By", addedBy]);
    if (c.createdAt) rows.push(["Created At", formatDateTime(c.createdAt)]);

    rows.forEach(([label, value, isText]) => {
      const r = detailSheet.addRow([label, value]);
      r.height = 20;

      const labelCell = r.getCell(1);
      labelCell.font = { bold: true, size: 10, color: { argb: "FF334155" } };
      labelCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF8FAFC" },
      };
      labelCell.alignment = { vertical: "middle" };
      labelCell.border = thinBorder;

      const valueCell = r.getCell(2);
      valueCell.font = { size: 10, color: { argb: "FF0F172A" } };
      valueCell.alignment = { vertical: "middle", wrapText: true };
      valueCell.border = thinBorder;
      if (isText) {
        valueCell.numFmt = "@";
      }
    });

    // Blank spacer row between customers
    detailSheet.addRow([]);
  });

  // Sheet 2: Standard table view for filtering/sorting if needed
  const tableSheet = workbook.addWorksheet("Table View", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  tableSheet.columns = [
    { header: "S.No", key: "sno", width: 8 },
    { header: "Customer Name", key: "name", width: 26 },
    { header: "Contact Number", key: "phone", width: 18 },
    { header: "Reference Name", key: "refName", width: 24 },
    { header: "City / Village", key: "village", width: 22 },
    { header: "Address", key: "address", width: 30 },
    { header: "Email", key: "email", width: 26 },
    { header: "Company", key: "company", width: 22 },
    { header: "Purpose", key: "purpose", width: 22 },
    { header: "Status", key: "status", width: 14 },
    { header: "Notes", key: "notes", width: 30 },
    { header: "Added By", key: "addedBy", width: 22 },
    { header: "Created At", key: "createdAt", width: 22 },
  ];

  const headerRow = tableSheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4F46E5" },
    };
    cell.alignment = { vertical: "middle" };
  });

  customers.forEach((c, idx) => {
    const row = tableSheet.addRow({
      sno: idx + 1,
      name: c.name || "",
      phone: String(c.phone || c.mobile || ""),
      refName: c.refName || "",
      village: formatLocation(c),
      address: c.address || "",
      email: c.email || "",
      company: c.company || "",
      purpose: c.purpose || "",
      status: c.status || "active",
      notes: c.notes || "",
      addedBy: formatAddedBy(c),
      createdAt: c.createdAt ? formatDateTime(c.createdAt) : "",
    });
    row.getCell("phone").numFmt = "@";
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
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
