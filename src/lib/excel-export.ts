import * as XLSX from "xlsx";
import { AttendanceRecord } from "@/features/attendance/attendance.types";

/**
 * Format verification status text for spreadsheet export
 */
function getVerificationLabel(r: AttendanceRecord): string {
  if (r.timeApprovalStatus === "APPROVED") {
    return r.reviewedBy ? `Verified True (by ${r.reviewedBy})` : "Verified True";
  }
  if (r.timeApprovalStatus === "REJECTED") {
    return r.rejectionReason ? `Judged False (${r.rejectionReason})` : "Judged False";
  }
  if (r.timeApprovalStatus === "PENDING") {
    return `Pending HR Judgment (Submitted: ${r.submittedLoginTime || "-"} to ${r.submittedLogoutTime || "-"})`;
  }
  return "Direct Entry";
}

/**
 * Exports attendance records to formatted Excel (.xlsx) file
 */
export function exportAttendanceToExcel(
  records: AttendanceRecord[],
  filename = "Galactic_3D_Attendance_Register.xlsx",
  tasksByEmployee?: Record<string, string>
) {
  const formattedData = records.map((r, index) => ({
    "Sl No": index + 1,
    Date: r.attendanceDate,
    "Employee ID": r.empCode,
    "Employee Name": r.employeeName,
    Department: r.department,
    Mode: r.mode,
    "Login Time": r.loginTime || (r.timeApprovalStatus === "PENDING" ? `Sub: ${r.submittedLoginTime}` : "-"),
    "Logout Time": r.logoutTime || (r.timeApprovalStatus === "PENDING" ? `Sub: ${r.submittedLogoutTime}` : "-"),
    "Hours Worked": r.hoursWorked !== null ? r.hoursWorked : 0,
    "Verification Status": getVerificationLabel(r),
    "Tasks Worked On": tasksByEmployee?.[r.employeeName] || "-",
    "Daily Update Sent": r.dailyUpdateSent ? "Yes" : "No",
    Notes: r.notes || "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(formattedData);

  // Column widths for professional spreadsheet layout
  worksheet["!cols"] = [
    { wch: 6 }, // Sl No
    { wch: 12 }, // Date
    { wch: 14 }, // Employee ID
    { wch: 22 }, // Name
    { wch: 28 }, // Department
    { wch: 10 }, // Mode
    { wch: 14 }, // Login
    { wch: 14 }, // Logout
    { wch: 14 }, // Hours
    { wch: 28 }, // Verification Status
    { wch: 36 }, // Tasks Worked On
    { wch: 16 }, // Update Sent
    { wch: 35 }, // Notes
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance Register");
  XLSX.writeFile(workbook, filename);
}

/**
 * Exports attendance records to CSV file with customizable date-range and department filtering
 */
export function exportAttendanceToCSV(
  records: AttendanceRecord[],
  filename = "Galactic_3D_Attendance_Register.csv",
  options?: {
    startDate?: string;
    endDate?: string;
    department?: string;
    tasksByEmployee?: Record<string, string>;
  }
) {
  let filtered = [...records];

  if (options?.startDate) {
    filtered = filtered.filter((r) => r.attendanceDate >= options.startDate!);
  }
  if (options?.endDate) {
    filtered = filtered.filter((r) => r.attendanceDate <= options.endDate!);
  }
  if (options?.department && options.department !== "All") {
    filtered = filtered.filter((r) => r.department === options.department);
  }

  const headers = [
    "Sl No",
    "Date",
    "Employee ID",
    "Employee Name",
    "Department",
    "Mode",
    "Login Time",
    "Logout Time",
    "Hours Worked",
    "Verification Status",
    "Tasks Worked On",
    "Daily Update Sent",
    "Notes",
  ];

  const rows = filtered.map((r, index) => [
    index + 1,
    r.attendanceDate,
    `"${r.empCode}"`,
    `"${r.employeeName}"`,
    `"${r.department}"`,
    r.mode,
    r.loginTime || (r.timeApprovalStatus === "PENDING" ? `Sub: ${r.submittedLoginTime}` : "-"),
    r.logoutTime || (r.timeApprovalStatus === "PENDING" ? `Sub: ${r.submittedLogoutTime}` : "-"),
    r.hoursWorked !== null ? r.hoursWorked : 0,
    `"${getVerificationLabel(r)}"`,
    `"${(options?.tasksByEmployee?.[r.employeeName] || "-").replace(/"/g, '""')}"`,
    r.dailyUpdateSent ? "Yes" : "No",
    `"${(r.notes || "").replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
