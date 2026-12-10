import { LeaveRequest, LeaveBalance, LeaveType, LeaveStatus, UpdateLeaveInput } from "./leave.types";
import { NotificationService } from "@/features/notifications/notification.service";
import { createClient } from "@/lib/supabase/client";

const INITIAL_LEAVE_REQUESTS: LeaveRequest[] = [];

export class LeaveService {
  private static STORAGE_KEY = "g3d_leave_requests_prod";
  private static REQUEST_SELECT =
    "*, employees(id, user_id, employee_id, first_name, last_name, department), reviewer:profiles!leave_requests_reviewed_by_fkey(full_name)";

  private static isSupabaseConfigured(): boolean {
    return Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static getSupabaseClient() {
    const supabase = createClient();
    if (!supabase) {
      throw new Error("Unable to initialize Supabase to load leave requests.");
    }
    return supabase;
  }

  private static mapSupabaseRequest(row: any): LeaveRequest {
    const employee = Array.isArray(row.employees) ? row.employees[0] : row.employees;
    const reviewer = Array.isArray(row.reviewer) ? row.reviewer[0] : row.reviewer;

    return {
      id: row.id,
      employeeId: employee?.user_id || row.employee_id,
      empCode: employee?.employee_id || "",
      employeeName: [employee?.first_name, employee?.last_name].filter(Boolean).join(" "),
      department: employee?.department || "",
      leaveType: row.leave_type,
      startDate: row.start_date,
      endDate: row.end_date,
      daysCount: Number(row.days_count),
      reason: row.reason,
      status: row.status,
      reviewedBy: reviewer?.full_name || undefined,
      reviewedAt: row.reviewed_at || undefined,
      adminNotes: row.admin_notes || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private static async getEmployeeRow(
    supabase: ReturnType<typeof createClient>,
    userId: string,
    employeeCode: string
  ): Promise<{ id: string; user_id: string | null }> {
    if (!supabase) {
      throw new Error("Unable to initialize Supabase to load leave requests.");
    }

    const { data, error } = await supabase
      .from("employees")
      .select("id, user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find employee leave profile: ${error.message}`);
    }
    if (data) return data;

    const { data: employee, error: employeeError } = await supabase
      .from("employees")
      .select("id, user_id")
      .eq("employee_id", employeeCode)
      .maybeSingle();

    if (employeeError) {
      throw new Error(`Failed to find employee leave profile: ${employeeError.message}`);
    }
    if (!employee) {
      throw new Error(`No employee record found for ${employeeCode}.`);
    }

    return employee;
  }

  private static async migrateLegacyRequests(
    supabase: NonNullable<ReturnType<typeof createClient>>,
    authUserId: string
  ): Promise<boolean> {
    if (typeof window === "undefined") return false;

    const legacyRequests = this.getStored().filter(
      (request) => request.employeeId === authUserId && !request.id.startsWith("supabase:")
    );
    if (legacyRequests.length === 0) return false;

    const employee = await this.getEmployeeRow(
      supabase,
      authUserId,
      legacyRequests[0].empCode
    );

    for (const request of legacyRequests) {
      const { error } = await supabase.from("leave_requests").upsert(
        {
          employee_id: employee.id,
          leave_type: request.leaveType,
          start_date: request.startDate,
          end_date: request.endDate,
          days_count: request.daysCount,
          reason: request.reason,
          status: request.status,
          reviewed_at: request.reviewedAt || null,
          admin_notes: request.adminNotes || null,
          created_at: request.createdAt,
          legacy_id: `${authUserId}:${request.id}`,
        },
        { onConflict: "legacy_id", ignoreDuplicates: true }
      );

      if (error) {
        throw new Error(`Failed to sync saved leave request: ${error.message}`);
      }
    }

    const migratedIds = new Set(legacyRequests.map((request) => request.id));
    this.saveStored(this.getStored().filter((request) => !migratedIds.has(request.id)));
    return true;
  }

  private static async getSupabaseRequests(): Promise<LeaveRequest[]> {
    const supabase = this.getSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      throw new Error(`Failed to identify signed-in user for leave requests: ${authError.message}`);
    }
    if (!user) {
      throw new Error("You must be signed in to load leave requests.");
    }

    const loadRequests = async () => {
      const { data, error } = await supabase
        .from("leave_requests")
        .select(this.REQUEST_SELECT)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to load leave requests: ${error.message}`);
      }

      return (data || []).map((row: any) => this.mapSupabaseRequest(row));
    };

    let requests = await loadRequests();
    if (await this.migrateLegacyRequests(supabase, user.id)) {
      requests = await loadRequests();
    }
    return requests;
  }

  private static async getSupabaseRequest(id: string): Promise<LeaveRequest> {
    const { data, error } = await this.getSupabaseClient()
      .from("leave_requests")
      .select(this.REQUEST_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load leave request: ${error.message}`);
    }
    if (!data) {
      throw new Error("Leave request not found.");
    }

    return this.mapSupabaseRequest(data);
  }

  private static async updateSupabaseRequest(
    id: string,
    updates: Record<string, unknown>
  ): Promise<LeaveRequest> {
    const { data, error } = await this.getSupabaseClient()
      .from("leave_requests")
      .update(updates)
      .eq("id", id)
      .select(this.REQUEST_SELECT)
      .single();

    if (error || !data) {
      throw new Error(`Failed to update leave request: ${error?.message || "No request returned."}`);
    }

    return this.mapSupabaseRequest(data);
  }

  private static getStored(): LeaveRequest[] {
    if (typeof window === "undefined") return INITIAL_LEAVE_REQUESTS;
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (data) return JSON.parse(data);
    } catch (error) {
      console.error("Failed to notify HR about new leave application:", error);
    }
    this.saveStored(INITIAL_LEAVE_REQUESTS);
    return INITIAL_LEAVE_REQUESTS;
  }

  private static saveStored(data: LeaveRequest[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("Failed to notify employee about leave decision:", error);
    }
  }

  public static async getLeaveRequests(employeeId?: string): Promise<LeaveRequest[]> {
    const list = this.isSupabaseConfigured()
      ? await this.getSupabaseRequests()
      : this.getStored();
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

    let newRequest: LeaveRequest;
    if (this.isSupabaseConfigured()) {
      const supabase = this.getSupabaseClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw new Error(`Failed to identify signed-in user for leave submission: ${authError.message}`);
      }
      if (!user) {
        throw new Error("You must be signed in to submit a leave request.");
      }

      const employee = await this.getEmployeeRow(supabase, user.id, input.empCode);
      const { data, error } = await supabase
        .from("leave_requests")
        .insert({
          employee_id: employee.id,
          leave_type: input.leaveType,
          start_date: input.startDate,
          end_date: input.endDate,
          days_count: daysCount,
          reason: input.reason,
        })
        .select(this.REQUEST_SELECT)
        .single();

      if (error || !data) {
        throw new Error(`Failed to submit leave request: ${error?.message || "No request returned."}`);
      }

      newRequest = this.mapSupabaseRequest(data);
    } else {
      newRequest = {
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
    }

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
    if (this.isSupabaseConfigured()) {
      const existing = await this.getSupabaseRequest(id);

      if (
        userRole !== "ADMIN / HR" &&
        existing.employeeId !== employeeId &&
        existing.empCode !== employeeId
      ) {
        throw new Error("Access Denied: You can only edit your own leave requests.");
      }
      if (existing.status !== "PENDING" && userRole !== "ADMIN / HR") {
        throw new Error("Cannot edit leave request that has already been reviewed by HR.");
      }

      const startDate = updates.startDate || existing.startDate;
      const endDate = updates.endDate || existing.endDate;
      if (new Date(endDate) < new Date(startDate)) {
        throw new Error("End date cannot be earlier than start date.");
      }
      const daysCount =
        Math.ceil(
          Math.abs(new Date(endDate).getTime() - new Date(startDate).getTime()) /
            (1000 * 60 * 60 * 24)
        ) + 1;

      return this.updateSupabaseRequest(id, {
        leave_type: updates.leaveType || existing.leaveType,
        start_date: startDate,
        end_date: endDate,
        days_count: daysCount,
        reason: updates.reason !== undefined ? updates.reason : existing.reason,
      });
    }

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
    if (this.isSupabaseConfigured()) {
      const existing = await this.getSupabaseRequest(id);
      if (
        userRole !== "ADMIN / HR" &&
        existing.employeeId !== employeeId &&
        existing.empCode !== employeeId
      ) {
        throw new Error("Access Denied: You can only rescind your own leave requests.");
      }
      if (existing.status === "RESCINDED") {
        throw new Error("Leave request is already rescinded.");
      }

      return this.updateSupabaseRequest(id, {
        status: "RESCINDED",
        admin_notes: existing.adminNotes
          ? `${existing.adminNotes} (Rescinded by employee)`
          : "Rescinded by employee",
      });
    }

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
    if (this.isSupabaseConfigured()) {
      const existing = await this.getSupabaseRequest(id);
      if (
        userRole !== "ADMIN / HR" &&
        existing.employeeId !== employeeId &&
        existing.empCode !== employeeId
      ) {
        throw new Error("Access Denied: You can only delete your own leave requests.");
      }
      if (existing.status !== "PENDING" && userRole !== "ADMIN / HR") {
        throw new Error("Cannot delete a leave request that has already been reviewed by HR.");
      }

      return this.updateSupabaseRequest(id, {
        status: "RESCINDED",
        admin_notes: existing.adminNotes
          ? `${existing.adminNotes} (Deleted/Rescinded by employee from edit)`
          : "Deleted/Rescinded by employee from edit",
      });
    }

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
    if (this.isSupabaseConfigured()) {
      const { error } = await this.getSupabaseClient()
        .from("leave_requests")
        .delete()
        .eq("id", id);
      if (error) {
        throw new Error(`Failed to remove leave request: ${error.message}`);
      }
      return;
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
    notes?: string,
    reviewerId?: string
  ): Promise<LeaveRequest> {
    let reviewedItem: LeaveRequest;
    if (this.isSupabaseConfigured()) {
      reviewedItem = await this.updateSupabaseRequest(id, {
        status,
        reviewed_by: reviewerId || null,
        reviewed_at: new Date().toISOString(),
        admin_notes: notes || null,
      });
      if (!reviewedItem.reviewedBy) {
        reviewedItem.reviewedBy = reviewerName;
      }
    } else {
      const list = this.getStored();
      const index = list.findIndex((r) => r.id === id);
      if (index === -1) throw new Error("Leave request not found.");

      reviewedItem = {
        ...list[index],
        status,
        reviewedBy: reviewerName,
        reviewedAt: new Date().toISOString(),
        adminNotes: notes,
        updatedAt: new Date().toISOString(),
      };

      list[index] = reviewedItem;
      this.saveStored(list);
    }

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
