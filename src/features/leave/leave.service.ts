import { LeaveRequest, LeaveBalance, LeaveType, LeaveStatus, UpdateLeaveInput } from "./leave.types";
import { NotificationService } from "@/features/notifications/notification.service";

const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [];

export class LeaveService {
  private static STORAGE_KEY = "g3d_leave_requests_prod";

  private static getStored(): LeaveRequest[] {
    if (typeof window === "undefined") return INITIAL_LEAVE_REQUESTS;
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) return JSON.parse(data);
    } catch {}
    this.saveStored(INITIAL_LEAVE_REQUESTS);
    return INITIAL_LEAVE_REQUESTS;
  }

  private static saveStored(data: LeaveRequest[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  public static async getLeaveRequests(employeeId?: string): Promise<LeaveRequest[]> {
    const list = this.getStored();
    if (employeeId) {
      return list.filter((r) => r.employeeId === employeeId || r.empCode === employeeId);
    }
    return list;
  }

  public static async applyForLeave(input: {
    employeeId: string;
    empCode: string;
    employeeName: string;
    department: string;
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
  }): Promise<LeaveRequest> {
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);
    if (end < start) {
      throw new Error("End date cannot be earlier than start date.");
    }

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const daysCount = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const newRequest: LeaveRequest = {
      id: `leave-${Date.now()}`,
      employeeId: input.employeeId,
      empCode: input.empCode,
      employeeName: input.employeeName,
      department: input.department,
      leaveType: input.leaveType,
      startDate: input.startDate,
      endDate: input.endDate,
      daysCount,
      reason: input.reason,
      status: "PENDING",
      createdAt: new Date().toISOString(),
    };

    const list = this.getStored();
    list.unshift(newRequest);
    this.saveStored(list);

    // Notify ONLY HR/Admin of new leave application (not all employees)
    try {
      await NotificationService.addNotification({
        recipientId: "HR_ADMIN",
        title: "New Leave Application",
        message: `${input.employeeName} (${input.empCode}) applied for ${daysCount} day(s) of ${input.leaveType} leave starting ${input.startDate}.`,
        category: "LEAVE",
        link: "/leave",
      });
    } catch {}

    return newRequest;
  }

  /**
   * Employee Edits a Leave Request
   * Allowed while request is still PENDING (not yet reviewed by HR).
   */
  public static async updateLeaveRequest(
    id: string,
    employeeId: string,
    updates: UpdateLeaveInput,
    userRole?: string
  ): Promise<LeaveRequest> {
    const list = this.getStored();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) throw new Error("Leave request not found.");

    const existing = list[index];

    // Authorization: only owner employee or admin can edit
    if (userRole !== "ADMIN / HR" && existing.employeeId !== employeeId && existing.empCode !== employeeId) {
      throw new Error("Access Denied: You can only edit your own leave requests.");
    }

    if (existing.status !== "PENDING" && userRole !== "ADMIN / HR") {
      throw new Error("Cannot edit leave request that has already been reviewed by HR.");
    }

    const startDate = updates.startDate || existing.startDate;
    const endDate = updates.endDate || existing.endDate;

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      throw new Error("End date cannot be earlier than start date.");
    }

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const daysCount = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const updated: LeaveRequest = {
      ...existing,
      leaveType: updates.leaveType || existing.leaveType,
      startDate,
      endDate,
      daysCount,
      reason: updates.reason !== undefined ? updates.reason : existing.reason,
      updatedAt: new Date().toISOString(),
    };

    list[index] = updated;
    this.saveStored(list);
    return updated;
  }

  /**
   * Employee Rescinds (Cancels/Withdraws) a Leave Request
   * Can be rescinded while pending or upcoming.
   */
  public static async rescindLeaveRequest(
    id: string,
    employeeId: string,
    userRole?: string
  ): Promise<LeaveRequest> {
    const list = this.getStored();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) throw new Error("Leave request not found.");

    const existing = list[index];

    // Authorization: only owner employee or admin can rescind
    if (userRole !== "ADMIN / HR" && existing.employeeId !== employeeId && existing.empCode !== employeeId) {
      throw new Error("Access Denied: You can only rescind your own leave requests.");
    }

    if (existing.status === "RESCINDED") {
      throw new Error("Leave request is already rescinded.");
    }

    const updated: LeaveRequest = {
      ...existing,
      status: "RESCINDED",
      updatedAt: new Date().toISOString(),
      adminNotes: existing.adminNotes ? `${existing.adminNotes} (Rescinded by employee)` : "Rescinded by employee",
    };

    list[index] = updated;
    this.saveStored(list);
    return updated;
  }

  /**
   * Delete / Rescind Leave Request from edit modal
   * Only allowed as long as it has not been reviewed by HR (status === 'PENDING').
   * Marked as RESCINDED so it appears in the Rescinded section.
   */
  public static async deleteLeaveRequest(
    id: string,
    employeeId: string,
    userRole?: string
  ): Promise<LeaveRequest> {
    const list = this.getStored();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) throw new Error("Leave request not found.");

    const existing = list[index];

    if (userRole !== "ADMIN / HR" && existing.employeeId !== employeeId && existing.empCode !== employeeId) {
      throw new Error("Access Denied: You can only delete your own leave requests.");
    }

    if (existing.status !== "PENDING" && userRole !== "ADMIN / HR") {
      throw new Error("Cannot delete a leave request that has already been reviewed by HR.");
    }

    const updated: LeaveRequest = {
      ...existing,
      status: "RESCINDED",
      updatedAt: new Date().toISOString(),
      adminNotes: existing.adminNotes
        ? `${existing.adminNotes} (Deleted/Rescinded by employee)`
        : "Deleted/Rescinded by employee from edit",
    };

    list[index] = updated;
    this.saveStored(list);
    return updated;
  }

  /**
   * Permanently remove a leave record (HR / Admin only)
   */
  public static async removeLeaveRecord(id: string, userRole?: string): Promise<void> {
    if (userRole !== "ADMIN / HR") {
      throw new Error("Access Denied: Only HR / Admin can permanently remove leave records.");
    }
    const list = this.getStored();
    const filtered = list.filter((r) => r.id !== id);
    this.saveStored(filtered);
  }

  /**
   * HR Reviews Leave Request (Approve or Reject).
   * Automatically notifies the employee of the judgment!
   */
  public static async reviewLeaveRequest(
    id: string,
    status: "APPROVED" | "REJECTED",
    reviewerName: string,
    notes?: string
  ): Promise<LeaveRequest> {
    const list = this.getStored();
    const index = list.findIndex((r) => r.id === id);
    if (index === -1) throw new Error("Leave request not found.");

    const reviewedItem = {
      ...list[index],
      status,
      reviewedBy: reviewerName,
      reviewedAt: new Date().toISOString(),
      adminNotes: notes,
      updatedAt: new Date().toISOString(),
    };

    list[index] = reviewedItem;
    this.saveStored(list);

    // Send real-time notification to employee about the judgment
    try {
      await NotificationService.addNotification({
        recipientId: reviewedItem.employeeId,
        title: `Leave Request ${status === "APPROVED" ? "Approved" : "Rejected"}`,
        message: `Your ${reviewedItem.leaveType} leave application for ${reviewedItem.startDate} to ${reviewedItem.endDate} has been ${status === "APPROVED" ? "approved" : "rejected"} by ${reviewerName}.${notes ? ` HR Note: "${notes}"` : ""}`,
        category: "LEAVE",
        link: "/leave",
      });
    } catch {}

    return reviewedItem;
  }
}
