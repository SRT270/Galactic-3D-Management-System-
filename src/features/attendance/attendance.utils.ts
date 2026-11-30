import { AttendanceMode, AttendanceRecord, AttendanceSummary } from "./attendance.types";

/**
 * Automatically calculates working hours based on mode and time entries.
 * Returns 0 for Leave, null for incomplete entries, or rounded hours.
 */
export function calculateWorkingHours(
  mode: AttendanceMode,
  loginTime: string | null | undefined,
  logoutTime: string | null | undefined
): number | null {
  if (mode === "Leave") {
    return 0.0;
  }

  if (!loginTime || !logoutTime) {
    return null;
  }

  const [inH, inM] = loginTime.split(":").map(Number);
  const [outH, outM] = logoutTime.split(":").map(Number);

  if (isNaN(inH) || isNaN(inM) || isNaN(outH) || isNaN(outM)) {
    return null;
  }

  const inMinutes = inH * 60 + inM;
  const outMinutes = outH * 60 + outM;

  if (outMinutes < inMinutes) {
    return null;
  }

  const hours = (outMinutes - inMinutes) / 60.0;
  return Math.round(hours * 100) / 100;
}

/**
 * Computes monthly/daily summary metrics from attendance records
 * Only verified/approved records count towards official working days and hours!
 */
export function computeAttendanceSummary(records: AttendanceRecord[]): AttendanceSummary {
  let office = 0;
  let wfh = 0;
  let leave = 0;
  let totalHours = 0;
  let hoursCount = 0;
  let pendingCount = 0;
  let pendingLogin = 0;
  let pendingLogout = 0;

  for (const r of records) {
    const isLoginPending = r.loginApprovalStatus === "PENDING";
    const isLogoutPending = r.logoutApprovalStatus === "PENDING";

    if (isLoginPending) pendingLogin++;
    if (isLogoutPending) pendingLogout++;
    if (isLoginPending || isLogoutPending || r.timeApprovalStatus === "PENDING") {
      pendingCount++;
    }

    if (r.mode === "Office") office++;
    else if (r.mode === "WFH") wfh++;
    else if (r.mode === "Leave") leave++;

    // Only count approved hours towards working averages
    if (
      (r.timeApprovalStatus === "APPROVED" ||
        (r.loginApprovalStatus === "APPROVED" && r.logoutApprovalStatus === "APPROVED")) &&
      r.hoursWorked !== null &&
      r.hoursWorked > 0
    ) {
      totalHours += r.hoursWorked;
      hoursCount++;
    }
  }

  const avgHours = hoursCount > 0 ? Math.round((totalHours / hoursCount) * 10) / 10 : 0;

  return {
    totalRecords: records.length,
    officeCount: office,
    wfhCount: wfh,
    leaveCount: leave,
    averageHours: avgHours,
    totalWorkingDays: office + wfh,
    pendingApprovalCount: pendingCount,
    pendingLoginCount: pendingLogin,
    pendingLogoutCount: pendingLogout,
  };
}
