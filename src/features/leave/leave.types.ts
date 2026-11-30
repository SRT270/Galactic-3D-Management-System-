export type LeaveType = "Casual" | "Sick" | "Annual" | "Maternity" | "Paternity";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED" | "RESCINDED";

export interface LeaveRequest {
  id: string;
  employeeId: string;
  empCode: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  adminNotes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface UpdateLeaveInput {
  leaveType?: LeaveType;
  startDate?: string;
  endDate?: string;
  reason?: string;
}

export interface LeaveBalance {
  employeeId: string;
  year: number;
  casualTotal: number;
  casualUsed: number;
  sickTotal: number;
  sickUsed: number;
  annualTotal: number;
  annualUsed: number;
}
