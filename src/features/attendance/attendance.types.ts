export type AttendanceMode = "Office" | "WFH" | "Leave";
export type TimeApprovalStatus = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";

export interface AttendanceRecord {
  id: string; // UUID
  employeeId: string; // references employees.id
  employeeUserId?: string;
  empCode: string; // G3D-EMP-XXX
  employeeName: string;
  department: string;
  attendanceDate: string; // YYYY-MM-DD
  mode: AttendanceMode;
  
  // Official verified times (only populated once approved by HR)
  loginTime: string | null; // HH:MM:SS or HH:MM
  logoutTime: string | null; // HH:MM:SS or HH:MM
  hoursWorked: number | null; // computed when both login & logout are approved
  
  // Employee submitted times (can be submitted separately)
  submittedLoginTime: string | null;
  submittedLogoutTime: string | null;

  // Independent approval status for login and logout
  loginApprovalStatus: TimeApprovalStatus;
  logoutApprovalStatus: TimeApprovalStatus;
  loginReviewedBy?: string | null;
  loginReviewedAt?: string | null;
  loginRejectionReason?: string | null;
  logoutReviewedBy?: string | null;
  logoutReviewedAt?: string | null;
  logoutRejectionReason?: string | null;

  // Overall status for backward compatibility & filtering
  timeApprovalStatus: TimeApprovalStatus;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;

  dailyUpdateSent: boolean;
  notes: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAttendanceInput {
  employeeId: string;
  attendanceDate: string;
  mode: AttendanceMode;
  loginTime?: string | null;
  logoutTime?: string | null;
  notes?: string;
  dailyUpdateSent?: boolean;
  timeApprovalStatus?: TimeApprovalStatus;
  loginApprovalStatus?: TimeApprovalStatus;
  logoutApprovalStatus?: TimeApprovalStatus;
}

export interface UpdateAttendanceInput {
  mode?: AttendanceMode;
  loginTime?: string | null;
  logoutTime?: string | null;
  notes?: string;
  dailyUpdateSent?: boolean;
  timeApprovalStatus?: TimeApprovalStatus;
  loginApprovalStatus?: TimeApprovalStatus;
  logoutApprovalStatus?: TimeApprovalStatus;
  rejectionReason?: string | null;
}

export interface SubmitTimeInput {
  attendanceDate: string;
  mode: AttendanceMode;
  submitType?: "login" | "logout" | "both";
  loginTime?: string | null;
  logoutTime?: string | null;
  dailyUpdateSent?: boolean;
  notes?: string;
}

export interface AttendanceSummary {
  totalRecords: number;
  officeCount: number;
  wfhCount: number;
  leaveCount: number;
  averageHours: number;
  totalWorkingDays: number;
  pendingApprovalCount: number;
  pendingLoginCount: number;
  pendingLogoutCount: number;
}
