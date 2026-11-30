import { AttendanceMode, CreateAttendanceInput } from "./attendance.types";

export function validateAttendanceInput(input: Partial<CreateAttendanceInput>): {
  isValid: boolean;
  error?: string;
} {
  const VALID_MODES: AttendanceMode[] = ["Office", "WFH", "Leave"];

  if (!input.employeeId) {
    return { isValid: false, error: "Employee selection is required." };
  }

  if (!input.attendanceDate) {
    return { isValid: false, error: "Attendance date is required." };
  }

  if (!input.mode || !VALID_MODES.includes(input.mode)) {
    return { isValid: false, error: "Mode must be strictly 'Office', 'WFH', or 'Leave'." };
  }

  if (input.mode === "Leave") {
    // Leave records must not have login/logout times
    if (input.loginTime || input.logoutTime) {
      return { isValid: false, error: "Leave entries cannot contain login or logout times." };
    }
  } else {
    // For Office / WFH, if both login & logout provided, check logout >= login
    if (input.loginTime && input.logoutTime) {
      const [lInH, lInM] = input.loginTime.split(":").map(Number);
      const [lOutH, lOutM] = input.logoutTime.split(":").map(Number);
      const inMins = lInH * 60 + lInM;
      const outMins = lOutH * 60 + lOutM;

      if (outMins < inMins) {
        return { isValid: false, error: "Logout time cannot be earlier than login time." };
      }
    }
  }

  return { isValid: true };
}
