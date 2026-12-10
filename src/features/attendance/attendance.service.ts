import { createClient } from "@/lib/supabase/client";
import {
  AttendanceRecord,
  CreateAttendanceInput,
  UpdateAttendanceInput,
  SubmitTimeInput,
  TimeApprovalStatus,
} from "./attendance.types";
import { calculateWorkingHours } from "./attendance.utils";
import { validateAttendanceInput } from "./attendance.validation";
import { NotificationService } from "@/features/notifications/notification.service";

export interface DashboardAttendanceSummary {
  officeCount: number;
  wfhCount: number;
  leaveCount: number;
  departmentBreakdown: {
    department: string;
    officeCount: number;
    wfhCount: number;
    leaveCount: number;
  }[];
}

function summarizeDepartmentCounts(
  departmentBreakdown: DashboardAttendanceSummary["departmentBreakdown"]
): DashboardAttendanceSummary {
  return departmentBreakdown.reduce<DashboardAttendanceSummary>(
    (summary, department) => ({
      officeCount: summary.officeCount + department.officeCount,
      wfhCount: summary.wfhCount + department.wfhCount,
      leaveCount: summary.leaveCount + department.leaveCount,
      departmentBreakdown: [...summary.departmentBreakdown, department],
    }),
    { officeCount: 0, wfhCount: 0, leaveCount: 0, departmentBreakdown: [] }
  );
}

// Generate realistic seeded records matching the black Excel reference tracker
function generateSeedAttendance(): AttendanceRecord[] {
  const staff = [
    { id: "10000000-0000-0000-0000-000000000001", code: "G3D-EMP-001", name: "Meghana Kumari", dept: "Administration & HR" },
    { id: "10000000-0000-0000-0000-000000000002", code: "G3D-EMP-002", name: "Preethi", dept: "Tech Department" },
    { id: "10000000-0000-0000-0000-000000000003", code: "G3D-EMP-003", name: "V S Kiran", dept: "Tech Department" },
    { id: "10000000-0000-0000-0000-000000000004", code: "G3D-EMP-004", name: "Akshay", dept: "Business Department" },
    { id: "10000000-0000-0000-0000-000000000005", code: "G3D-EMP-005", name: "Sehrish Mushtaq", dept: "Business Department" },
    { id: "10000000-0000-0000-0000-000000000006", code: "G3D-EMP-006", name: "Sohana", dept: "Digital Team" },
    { id: "10000000-0000-0000-0000-000000000007", code: "G3D-EMP-007", name: "Rachana", dept: "Research & Development (R&D)" },
    { id: "10000000-0000-0000-0000-000000000008", code: "G3D-EMP-008", name: "Punith S", dept: "Research & Development (R&D)" },
    { id: "10000000-0000-0000-0000-000000000009", code: "G3D-EMP-009", name: "Krish V", dept: "Research & Development (R&D)" },
    { id: "10000000-0000-0000-0000-000000000010", code: "G3D-EMP-010", name: "Sneha Rokaya T", dept: "Research & Development (R&D)" },
  ];

  const records: AttendanceRecord[] = [];
  const today = new Date();

  // Generate 7 days of recent attendance
  for (let d = 0; d < 7; d++) {
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() - d);
    const dateStr = targetDate.toISOString().split("T")[0];
    const isWeekend = targetDate.getDay() === 0 || targetDate.getDay() === 6;

    if (isWeekend) continue; // Exclude weekends from default schedule

    for (const member of staff) {
      let mode: "Office" | "WFH" | "Leave" = "Office";
      let login = "09:00";
      let logout = "18:00";
      let notes = "DMLS operations & engineering tasks";
      let loginStatus: TimeApprovalStatus = "APPROVED";
      let logoutStatus: TimeApprovalStatus = "APPROVED";
      let submittedLogin: string | null = login;
      let submittedLogout: string | null = logout;

      // Realistic separate submission examples for today (d === 0)
      if (d === 0 && member.code === "G3D-EMP-002") {
        // Preethi submitted Login Time in the morning, Logout not submitted yet!
        mode = "Office";
        loginStatus = "PENDING";
        logoutStatus = "NOT_SUBMITTED";
        submittedLogin = "08:45";
        submittedLogout = null;
        login = "";
        logout = "";
        notes = "Website maintenance & internal tools (Morning login submitted, pending HR verification)";
      } else if (d === 0 && member.code === "G3D-EMP-003") {
        // V S Kiran had login verified earlier, and now submitted logout in the evening!
        mode = "WFH";
        loginStatus = "APPROVED";
        logoutStatus = "PENDING";
        login = "09:15";
        submittedLogin = "09:15";
        submittedLogout = "18:30";
        logout = "";
        notes = "Internal team tools development (Login verified, evening logout pending HR)";
      } else if (member.code === "G3D-EMP-003") {
        mode = "WFH";
        login = "09:15";
        logout = "18:30";
        submittedLogin = login;
        submittedLogout = logout;
        notes = "Internal team tools development";
      } else if (member.code === "G3D-EMP-006" && d === 1) {
        mode = "Leave";
        login = "";
        logout = "";
        submittedLogin = null;
        submittedLogout = null;
        loginStatus = "APPROVED";
        logoutStatus = "APPROVED";
        notes = "Casual leave (approved)";
      } else if (member.code === "G3D-EMP-007" && d % 2 === 1) {
        mode = "WFH";
        login = "09:30";
        logout = "18:00";
        submittedLogin = login;
        submittedLogout = logout;
        notes = "Drone Engine & On-Chip Cooling R&D";
      }

      // Compute overall status
      let overallStatus: TimeApprovalStatus = "APPROVED";
      if (loginStatus === "PENDING" || logoutStatus === "PENDING") {
        overallStatus = "PENDING";
      } else if ((loginStatus as string) === "REJECTED" || (logoutStatus as string) === "REJECTED") {
        overallStatus = "REJECTED";
      }

      const officialLogin = loginStatus === "APPROVED" && mode !== "Leave" && login ? login : null;
      const officialLogout = logoutStatus === "APPROVED" && mode !== "Leave" && logout ? logout : null;
      const hours =
        officialLogin && officialLogout
          ? calculateWorkingHours(mode, officialLogin, officialLogout)
          : mode === "Leave"
          ? 0.0
          : null;

      records.push({
        id: `att-${member.code}-${dateStr}`,
        employeeId: member.id,
        empCode: member.code,
        employeeName: member.name,
        department: member.dept,
        attendanceDate: dateStr,
        mode,
        loginTime: officialLogin,
        logoutTime: officialLogout,
        hoursWorked: hours,
        submittedLoginTime: submittedLogin,
        submittedLogoutTime: submittedLogout,
        loginApprovalStatus: loginStatus,
        logoutApprovalStatus: logoutStatus,
        timeApprovalStatus: overallStatus,
        loginReviewedBy: loginStatus === "APPROVED" ? "Meghana Kumari (HR)" : null,
        loginReviewedAt: loginStatus === "APPROVED" ? targetDate.toISOString() : null,
        logoutReviewedBy: logoutStatus === "APPROVED" ? "Meghana Kumari (HR)" : null,
        logoutReviewedAt: logoutStatus === "APPROVED" ? targetDate.toISOString() : null,
        reviewedBy: overallStatus === "APPROVED" ? "Meghana Kumari (HR)" : null,
        reviewedAt: overallStatus === "APPROVED" ? targetDate.toISOString() : null,
        dailyUpdateSent: mode !== "Leave",
        notes,
        createdAt: targetDate.toISOString(),
        updatedAt: targetDate.toISOString(),
      });
    }
  }

  return records;
}

export class AttendanceService {
  private static STORAGE_KEY = "g3d_attendance_records_prod";

  private static dispatchNotification(
    notification: Parameters<typeof NotificationService.addNotification>[0]
  ): void {
    void NotificationService.addNotification(notification).catch((error) => {
      console.error("Failed to send attendance notification:", error);
    });
  }

  private static notifyHrOfAttendanceSubmission(
    record: AttendanceRecord,
    isLoginSub: boolean,
    isLogoutSub: boolean
  ): void {
    const submittedTimes = [
      isLoginSub && record.submittedLoginTime
        ? `login ${record.submittedLoginTime}`
        : null,
      isLogoutSub && record.submittedLogoutTime
        ? `logout ${record.submittedLogoutTime}`
        : null,
    ].filter(Boolean);

    this.dispatchNotification({
      recipientId: "HR_ADMIN",
      title: "Attendance Submitted",
      message: `${record.employeeName} (${record.empCode}) submitted ${submittedTimes.join(
        " and "
      )} for ${record.attendanceDate}.`,
      category: "ATTENDANCE",
      link: "/attendance",
    });
  }

  private static isSupabaseConfigured(): boolean {
    return Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }

  private static getSupabaseClient() {
    const supabase = createClient();
    if (!supabase) {
      throw new Error("Unable to initialize Supabase to load attendance records.");
    }
    return supabase;
  }

  private static mapSupabaseRecord(row: any): AttendanceRecord {
    const employee = Array.isArray(row.employees) ? row.employees[0] : row.employees;
    return {
      id: row.id,
      employeeId: row.employee_id,
      employeeUserId: employee?.user_id || undefined,
      empCode: employee?.employee_id || "",
      employeeName: [employee?.first_name, employee?.last_name].filter(Boolean).join(" "),
      department: employee?.department || "",
      attendanceDate: row.attendance_date,
      mode: row.mode,
      loginTime: row.login_time,
      logoutTime: row.logout_time,
      hoursWorked: row.hours_worked === null ? null : Number(row.hours_worked),
      submittedLoginTime: row.submitted_login_time,
      submittedLogoutTime: row.submitted_logout_time,
      loginApprovalStatus: row.login_approval_status || "NOT_SUBMITTED",
      logoutApprovalStatus: row.logout_approval_status || "NOT_SUBMITTED",
      loginReviewedBy: row.login_reviewed_by,
      loginReviewedAt: row.login_reviewed_at,
      loginRejectionReason: row.login_rejection_reason,
      logoutReviewedBy: row.logout_reviewed_by,
      logoutReviewedAt: row.logout_reviewed_at,
      logoutRejectionReason: row.logout_rejection_reason,
      timeApprovalStatus: row.time_approval_status,
      rejectionReason: row.rejection_reason,
      reviewedAt: row.reviewed_at,
      dailyUpdateSent: row.daily_update_sent,
      notes: row.notes || "",
      createdBy: row.created_by || undefined,
      updatedBy: row.updated_by || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private static async getSupabaseRecords(): Promise<AttendanceRecord[]> {
    const { data, error } = await this.getSupabaseClient()
      .from("attendance")
      .select("*, employees(id, user_id, employee_id, first_name, last_name, department)")
      .order("attendance_date", { ascending: false });

    if (error) {
      throw new Error(`Failed to load attendance records: ${error.message}`);
    }

    return (data || []).map((row: any) => this.mapSupabaseRecord(row));
  }

  private static async getAttendanceEmployee(
    userId: string,
    employeeCode: string
  ): Promise<{ id: string; userId: string | null }> {
    const supabase = this.getSupabaseClient();
    const { data, error } = await supabase
      .from("employees")
      .select("id, user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to find employee attendance profile: ${error.message}`);
    }
    if (data) return { id: data.id, userId: data.user_id };

    const { data: employee, error: employeeError } = await supabase
      .from("employees")
      .select("id, user_id")
      .eq("employee_id", employeeCode)
      .maybeSingle();

    if (employeeError) {
      throw new Error(`Failed to find employee attendance profile: ${employeeError.message}`);
    }
    if (!employee) {
      throw new Error(`No employee record found for ${employeeCode}.`);
    }

    return { id: employee.id, userId: employee.user_id };
  }

  private static async saveSupabaseRecord(
    record: AttendanceRecord
  ): Promise<AttendanceRecord> {
    const supabase = this.getSupabaseClient();
    const payload: Record<string, unknown> = {
      employee_id: record.employeeId,
      attendance_date: record.attendanceDate,
      mode: record.mode,
      login_time: record.loginTime,
      logout_time: record.logoutTime,
      submitted_login_time: record.submittedLoginTime,
      submitted_logout_time: record.submittedLogoutTime,
      login_approval_status: record.loginApprovalStatus,
      logout_approval_status: record.logoutApprovalStatus,
      login_reviewed_by: record.loginReviewedBy || null,
      login_reviewed_at: record.loginReviewedAt || null,
      login_rejection_reason: record.loginRejectionReason || null,
      logout_reviewed_by: record.logoutReviewedBy || null,
      logout_reviewed_at: record.logoutReviewedAt || null,
      logout_rejection_reason: record.logoutRejectionReason || null,
      time_approval_status: record.timeApprovalStatus,
      rejection_reason: record.rejectionReason || null,
      reviewed_at: record.reviewedAt || null,
      daily_update_sent: record.dailyUpdateSent,
      notes: record.notes,
    };

    if (/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(record.id)) {
      payload.id = record.id;
    }

    const { data, error } = await supabase
      .from("attendance")
      .upsert(payload, { onConflict: "employee_id,attendance_date" })
      .select("*, employees(id, user_id, employee_id, first_name, last_name, department)")
      .single();

    if (error || !data) {
      throw new Error(`Failed to save attendance record: ${error?.message || "No record returned."}`);
    }

    return this.mapSupabaseRecord(data);
  }

  private static getStoredRecords(): AttendanceRecord[] {
    if (typeof window === "undefined") {
      return [];
    }
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {}
    return [];
  }

  private static saveStoredRecords(records: AttendanceRecord[]): void {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(records));
    } catch {}
  }

  public static async getAttendanceRecords(filter?: {
    search?: string;
    department?: string;
    mode?: string;
    date?: string;
    employeeId?: string;
  }): Promise<AttendanceRecord[]> {
    let records = this.isSupabaseConfigured()
      ? await this.getSupabaseRecords()
      : this.getStoredRecords();

    if (filter) {
      if (filter.employeeId) {
        records = records.filter(
          (r) => r.employeeId === filter.employeeId || r.empCode === filter.employeeId
        );
      }
      if (filter.date) {
        records = records.filter((r) => r.attendanceDate === filter.date);
      }
      if (filter.department && filter.department !== "All") {
        records = records.filter((r) => r.department === filter.department);
      }
      if (filter.mode && filter.mode !== "All") {
        records = records.filter((r) => r.mode === filter.mode);
      }
      if (filter.search) {
        const query = filter.search.toLowerCase();
        records = records.filter(
          (r) =>
            r.employeeName.toLowerCase().includes(query) ||
            r.empCode.toLowerCase().includes(query) ||
            r.notes?.toLowerCase().includes(query)
        );
      }
    }

    return records.sort((a, b) => b.attendanceDate.localeCompare(a.attendanceDate));
  }

  public static async getDashboardAttendanceSummary(
    attendanceDate: string
  ): Promise<DashboardAttendanceSummary> {
    if (this.isSupabaseConfigured()) {
      const { data, error } = await this.getSupabaseClient().rpc(
        "get_dashboard_attendance_summary",
        { p_attendance_date: attendanceDate }
      );
      if (error) {
        if (error.code === "PGRST202") {
          throw new Error(
            "The shared dashboard function is not installed in this Supabase project. Apply supabase/migrations/018_shared_dashboard_attendance_summary.sql, then reload the dashboard."
          );
        }
        throw new Error(`Failed to load workforce dashboard summary: ${error.message}`);
      }

      const departmentBreakdown = (data || []).map((row: {
        department: string;
        office_count: number;
        wfh_count: number;
        leave_count: number;
      }) => ({
        department: row.department,
        officeCount: Number(row.office_count),
        wfhCount: Number(row.wfh_count),
        leaveCount: Number(row.leave_count),
      }));
      return summarizeDepartmentCounts(departmentBreakdown);
    }

    const records = await this.getAttendanceRecords({ date: attendanceDate });
    const departmentCounts = new Map<string, DashboardAttendanceSummary["departmentBreakdown"][number]>();
    for (const record of records) {
      const department = record.department || "Unassigned";
      const counts = departmentCounts.get(department) || {
        department,
        officeCount: 0,
        wfhCount: 0,
        leaveCount: 0,
      };
      if (record.mode === "Office") counts.officeCount++;
      else if (record.mode === "WFH") counts.wfhCount++;
      else if (record.mode === "Leave") counts.leaveCount++;
      departmentCounts.set(department, counts);
    }

    const departmentBreakdown = [...departmentCounts.values()];
    return summarizeDepartmentCounts(departmentBreakdown);
  }

  /**
   * Employee Submits Login Time, Logout Time, or Both separately.
   * Creates or updates attendance record.
   * Official sheet login/logout times remain null until approved by HR!
   * Requirement: Employee CANNOT change clock-in or clock-out time after HR has reviewed.
   */
  public static async submitEmployeeTime(
    employeeId: string,
    empMeta: { code: string; name: string; dept: string },
    input: SubmitTimeInput,
    userRole?: string
  ): Promise<AttendanceRecord> {
    const isLoginSub = input.submitType === "login" || (!!input.loginTime && !input.logoutTime);
    const isLogoutSub = input.submitType === "logout" || (!input.loginTime && !!input.logoutTime);
    const isBothSub = !isLoginSub && !isLogoutSub;
    const employeeIdentity = this.isSupabaseConfigured()
      ? await this.getAttendanceEmployee(employeeId, empMeta.code)
      : null;
    const attendanceEmployeeId = employeeIdentity?.id || employeeId;

    const records = this.isSupabaseConfigured()
      ? await this.getAttendanceRecords({ employeeId: attendanceEmployeeId })
      : this.getStoredRecords();
    const existingIndex = records.findIndex(
      (r) =>
        (r.employeeId === attendanceEmployeeId || r.empCode === empMeta.code) &&
        r.attendanceDate === input.attendanceDate
    );

    if (existingIndex !== -1) {
      // Update existing record with the submitted time
      const existing = records[existingIndex];

      // Requirement 2: Employee cannot change clock-in and clock-out time after HR has reviewed
      if (userRole !== "ADMIN / HR") {
        const isLoginReviewed =
          existing.loginApprovalStatus === "APPROVED" || existing.loginApprovalStatus === "REJECTED";
        if (
          isLoginReviewed &&
          !isLogoutSub &&
          input.loginTime &&
          input.loginTime !== (existing.submittedLoginTime || existing.loginTime)
        ) {
          throw new Error("Cannot change clock-in (login) time after HR has reviewed and verified it.");
        }

        const isLogoutReviewed =
          existing.logoutApprovalStatus === "APPROVED" || existing.logoutApprovalStatus === "REJECTED";
        if (
          isLogoutReviewed &&
          !isLoginSub &&
          input.logoutTime &&
          input.logoutTime !== (existing.submittedLogoutTime || existing.logoutTime)
        ) {
          throw new Error("Cannot change clock-out (logout) time after HR has reviewed and verified it.");
        }
      }

      const newSubmittedLogin = isLogoutSub
        ? existing.submittedLoginTime
        : existing.loginApprovalStatus === "APPROVED" && userRole !== "ADMIN / HR"
        ? existing.submittedLoginTime
        : input.loginTime || existing.submittedLoginTime;

      const newSubmittedLogout = isLoginSub
        ? existing.submittedLogoutTime
        : existing.logoutApprovalStatus === "APPROVED" && userRole !== "ADMIN / HR"
        ? existing.submittedLogoutTime
        : input.logoutTime || existing.submittedLogoutTime;

      const newLoginStatus: TimeApprovalStatus = isLogoutSub
        ? existing.loginApprovalStatus
        : existing.loginApprovalStatus === "APPROVED" && userRole !== "ADMIN / HR"
        ? existing.loginApprovalStatus
        : "PENDING";

      const newLogoutStatus: TimeApprovalStatus = isLoginSub
        ? existing.logoutApprovalStatus
        : existing.logoutApprovalStatus === "APPROVED" && userRole !== "ADMIN / HR"
        ? existing.logoutApprovalStatus
        : "PENDING";

      const overallStatus: TimeApprovalStatus =
        newLoginStatus === "PENDING" || newLogoutStatus === "PENDING"
          ? "PENDING"
          : newLoginStatus === "REJECTED" || newLogoutStatus === "REJECTED"
          ? "REJECTED"
          : "APPROVED";

      const updated: AttendanceRecord = {
        ...existing,
        employeeUserId: existing.employeeUserId || employeeIdentity?.userId || undefined,
        mode: input.mode || existing.mode,
        submittedLoginTime: newSubmittedLogin,
        submittedLogoutTime: newSubmittedLogout,
        loginApprovalStatus: newLoginStatus,
        logoutApprovalStatus: newLogoutStatus,
        timeApprovalStatus: overallStatus,
        // Official times only populated if already approved
        loginTime: newLoginStatus === "APPROVED" ? existing.loginTime : null,
        logoutTime: newLogoutStatus === "APPROVED" ? existing.logoutTime : null,
        hoursWorked:
          newLoginStatus === "APPROVED" && newLogoutStatus === "APPROVED"
            ? existing.hoursWorked
            : null,
        dailyUpdateSent:
          input.dailyUpdateSent !== undefined ? input.dailyUpdateSent : existing.dailyUpdateSent,
        notes: input.notes || existing.notes,
        updatedAt: new Date().toISOString(),
      };

      records[existingIndex] = updated;
      if (this.isSupabaseConfigured()) {
        const saved = await this.saveSupabaseRecord(updated);
        if (userRole === "EMPLOYEE") {
          this.notifyHrOfAttendanceSubmission(saved, isLoginSub, isLogoutSub);
        }
        return saved;
      }
      this.saveStoredRecords(records);
      if (userRole === "EMPLOYEE") {
        this.notifyHrOfAttendanceSubmission(updated, isLoginSub, isLogoutSub);
      }
      return updated;
    }

    // Create new record with separate statuses
    const loginStatus: TimeApprovalStatus = isLogoutSub ? "NOT_SUBMITTED" : "PENDING";
    const logoutStatus: TimeApprovalStatus = isLoginSub ? "NOT_SUBMITTED" : "PENDING";

    const newRecord: AttendanceRecord = {
      id: crypto.randomUUID ? crypto.randomUUID() : `att-${Date.now()}`,
      employeeId: attendanceEmployeeId,
      employeeUserId: employeeIdentity?.userId || undefined,
      empCode: empMeta.code,
      employeeName: empMeta.name,
      department: empMeta.dept,
      attendanceDate: input.attendanceDate,
      mode: input.mode,
      loginTime: null, // Only populated once HR approves!
      logoutTime: null,
      hoursWorked: null,
      submittedLoginTime: input.loginTime || null,
      submittedLogoutTime: input.logoutTime || null,
      loginApprovalStatus: loginStatus,
      logoutApprovalStatus: logoutStatus,
      timeApprovalStatus: "PENDING",
      dailyUpdateSent: input.dailyUpdateSent || false,
      notes: input.notes || "Submitted by employee for HR verification",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    records.unshift(newRecord);
    if (this.isSupabaseConfigured()) {
      const saved = await this.saveSupabaseRecord(newRecord);
      if (userRole === "EMPLOYEE") {
        this.notifyHrOfAttendanceSubmission(saved, isLoginSub, isLogoutSub);
      }
      return saved;
    }
    this.saveStoredRecords(records);
    if (userRole === "EMPLOYEE") {
      this.notifyHrOfAttendanceSubmission(newRecord, isLoginSub, isLogoutSub);
    }
    return newRecord;
  }

  /**
   * HR / Admin judges employee login or logout time separately or both.
   * If True (approved): time is officially committed to the attendance sheet!
   * If False (rejected): official time is cleared and reason is logged.
   * Dispatches a notification to the employee about the judgment!
   */
  public static async judgeEmployeeTime(
    recordId: string,
    targetOrApproved: "login" | "logout" | "both" | boolean,
    isApprovedOrHrName?: boolean | string,
    hrAdminNameOrUserRole?: string,
    userRoleOrRejection?: string,
    rejectionReasonParam?: string
  ): Promise<AttendanceRecord> {
    let target: "login" | "logout" | "both" = "both";
    let isApproved = true;
    let hrAdminName = "HR Admin";
    let userRole = "ADMIN / HR";
    let rejectionReason = "";

    // Handle flexible overload
    if (typeof targetOrApproved === "boolean") {
      target = "both";
      isApproved = targetOrApproved;
      hrAdminName = (isApprovedOrHrName as string) || "HR Admin";
      userRole = hrAdminNameOrUserRole || "ADMIN / HR";
      rejectionReason = userRoleOrRejection || "";
    } else {
      target = targetOrApproved;
      isApproved = !!isApprovedOrHrName;
      hrAdminName = (hrAdminNameOrUserRole as string) || "HR Admin";
      userRole = userRoleOrRejection || "ADMIN / HR";
      rejectionReason = rejectionReasonParam || "";
    }

    if (userRole !== "ADMIN / HR") {
      throw new Error("Access Denied: Only HR / Admin can judge and approve attendance times.");
    }

    const records = this.isSupabaseConfigured()
      ? await this.getAttendanceRecords()
      : this.getStoredRecords();
    const index = records.findIndex((r) => r.id === recordId);
    if (index === -1) {
      throw new Error("Attendance record not found.");
    }

    const record = records[index];
    const nowIso = new Date().toISOString();

    let newLoginTime = record.loginTime;
    let newLogoutTime = record.logoutTime;
    let newLoginStatus = record.loginApprovalStatus || "NOT_SUBMITTED";
    let newLogoutStatus = record.logoutApprovalStatus || "NOT_SUBMITTED";
    let newLoginReviewedBy = record.loginReviewedBy;
    let newLogoutReviewedBy = record.logoutReviewedBy;
    let newLoginReason = record.loginRejectionReason;
    let newLogoutReason = record.logoutRejectionReason;

    // Verify / Judge Login Time
    if (target === "login" || target === "both") {
      if (isApproved) {
        newLoginTime = record.submittedLoginTime || record.loginTime || "09:00";
        newLoginStatus = "APPROVED";
        newLoginReviewedBy = hrAdminName;
        newLoginReason = null;

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Login Time Verified",
          message: `Your login time (${newLoginTime}) for ${record.attendanceDate} has been verified by HR (${hrAdminName}).`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      } else {
        newLoginTime = null;
        newLoginStatus = "REJECTED";
        newLoginReviewedBy = hrAdminName;
        newLoginReason = rejectionReason || "Login time judged inaccurate / rejected by HR.";

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Login Time Rejected",
          message: `Your login time submission for ${record.attendanceDate} was judged inaccurate by HR (${hrAdminName}): ${newLoginReason}`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      }
    }

    // Verify / Judge Logout Time
    if (target === "logout" || target === "both") {
      if (isApproved) {
        newLogoutTime = record.submittedLogoutTime || record.logoutTime || "18:00";
        newLogoutStatus = "APPROVED";
        newLogoutReviewedBy = hrAdminName;
        newLogoutReason = null;

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Logout Time Verified",
          message: `Your logout time (${newLogoutTime}) for ${record.attendanceDate} has been verified by HR (${hrAdminName}).`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      } else {
        newLogoutTime = null;
        newLogoutStatus = "REJECTED";
        newLogoutReviewedBy = hrAdminName;
        newLogoutReason = rejectionReason || "Logout time judged inaccurate / rejected by HR.";

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Logout Time Rejected",
          message: `Your logout time submission for ${record.attendanceDate} was judged inaccurate by HR (${hrAdminName}): ${newLogoutReason}`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      }
    }

    // Recompute hours worked only if BOTH login and logout are officially verified
    const bothApproved = newLoginStatus === "APPROVED" && newLogoutStatus === "APPROVED";
    const hours =
      bothApproved && newLoginTime && newLogoutTime
        ? calculateWorkingHours(record.mode, newLoginTime, newLogoutTime)
        : record.mode === "Leave"
        ? 0.0
        : null;

    const overallStatus: TimeApprovalStatus =
      newLoginStatus === "PENDING" || newLogoutStatus === "PENDING"
        ? "PENDING"
        : newLoginStatus === "REJECTED" || newLogoutStatus === "REJECTED"
        ? "REJECTED"
        : "APPROVED";

    const updated: AttendanceRecord = {
      ...record,
      loginTime: newLoginTime,
      logoutTime: newLogoutTime,
      hoursWorked: hours,
      loginApprovalStatus: newLoginStatus,
      logoutApprovalStatus: newLogoutStatus,
      timeApprovalStatus: overallStatus,
      loginReviewedBy: newLoginReviewedBy,
      logoutReviewedBy: newLogoutReviewedBy,
      loginReviewedAt: target === "login" || target === "both" ? nowIso : record.loginReviewedAt,
      logoutReviewedAt: target === "logout" || target === "both" ? nowIso : record.logoutReviewedAt,
      loginRejectionReason: newLoginReason,
      logoutRejectionReason: newLogoutReason,
      reviewedBy: hrAdminName,
      reviewedAt: nowIso,
      updatedAt: nowIso,
    };

    records[index] = updated;
    if (this.isSupabaseConfigured()) {
      return this.saveSupabaseRecord(updated);
    }
    this.saveStoredRecords(records);
    return updated;
  }

  /**
   * Reset or edit a rejected attendance punch by HR / Admin.
   * If correctedTime is provided, sets and approves the corrected time directly.
   * If correctedTime is omitted, clears the rejection status back to NOT_SUBMITTED so the employee can re-enter.
   */
  public static async resetRejectedTime(
    recordId: string,
    target: "login" | "logout" | "both",
    hrAdminName: string,
    userRole: string,
    correctedTime?: string
  ): Promise<AttendanceRecord> {
    if (userRole !== "ADMIN / HR") {
      throw new Error("Access Denied: Only HR / Admin can reset rejected attendance times.");
    }

    const records = this.isSupabaseConfigured()
      ? await this.getAttendanceRecords()
      : this.getStoredRecords();
    const index = records.findIndex((r) => r.id === recordId);
    if (index === -1) {
      throw new Error("Attendance record not found.");
    }

    const record = records[index];
    const nowIso = new Date().toISOString();

    let newLoginTime = record.loginTime;
    let newSubmittedLoginTime = record.submittedLoginTime;
    let newLoginStatus = record.loginApprovalStatus;
    let newLoginReason = record.loginRejectionReason;
    let newLoginReviewedBy = record.loginReviewedBy;
    let newLoginReviewedAt = record.loginReviewedAt;

    let newLogoutTime = record.logoutTime;
    let newSubmittedLogoutTime = record.submittedLogoutTime;
    let newLogoutStatus = record.logoutApprovalStatus;
    let newLogoutReason = record.logoutRejectionReason;
    let newLogoutReviewedBy = record.logoutReviewedBy;
    let newLogoutReviewedAt = record.logoutReviewedAt;

    if (target === "login" || target === "both") {
      if (correctedTime) {
        // Direct edit/correction by HR/Admin
        newLoginTime = correctedTime;
        newSubmittedLoginTime = correctedTime;
        newLoginStatus = "APPROVED";
        newLoginReason = null;
        newLoginReviewedBy = hrAdminName;
        newLoginReviewedAt = nowIso;

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Login Time Corrected by HR",
          message: `Your rejected login time for ${record.attendanceDate} was corrected and reset to ${correctedTime} by HR (${hrAdminName}).`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      } else {
        // Reset rejection back to allow employee to re-enter
        newLoginTime = null;
        newSubmittedLoginTime = null;
        newLoginStatus = "NOT_SUBMITTED";
        newLoginReason = null;
        newLoginReviewedBy = null;
        newLoginReviewedAt = null;

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Rejected Login Time Reset",
          message: `Your rejected login time for ${record.attendanceDate} has been reset by HR (${hrAdminName}). You can now re-enter your login time.`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      }
    }

    if (target === "logout" || target === "both") {
      if (correctedTime) {
        // Direct edit/correction by HR/Admin
        newLogoutTime = correctedTime;
        newSubmittedLogoutTime = correctedTime;
        newLogoutStatus = "APPROVED";
        newLogoutReason = null;
        newLogoutReviewedBy = hrAdminName;
        newLogoutReviewedAt = nowIso;

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Logout Time Corrected by HR",
          message: `Your rejected logout time for ${record.attendanceDate} was corrected and reset to ${correctedTime} by HR (${hrAdminName}).`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      } else {
        // Reset rejection back to allow employee to re-enter
        newLogoutTime = null;
        newSubmittedLogoutTime = null;
        newLogoutStatus = "NOT_SUBMITTED";
        newLogoutReason = null;
        newLogoutReviewedBy = null;
        newLogoutReviewedAt = null;

        this.dispatchNotification({
          recipientId: record.employeeUserId || record.employeeId,
          title: "Rejected Logout Time Reset",
          message: `Your rejected logout time for ${record.attendanceDate} has been reset by HR (${hrAdminName}). You can now re-enter your logout time.`,
          category: "ATTENDANCE",
          link: "/attendance",
        });
      }
    }

    // Recompute hours worked
    const bothApproved = newLoginStatus === "APPROVED" && newLogoutStatus === "APPROVED";
    const hours =
      bothApproved && newLoginTime && newLogoutTime
        ? calculateWorkingHours(record.mode, newLoginTime, newLogoutTime)
        : record.mode === "Leave"
        ? 0.0
        : null;

    const overallStatus: TimeApprovalStatus =
      newLoginStatus === "PENDING" || newLogoutStatus === "PENDING"
        ? "PENDING"
        : newLoginStatus === "REJECTED" || newLogoutStatus === "REJECTED"
        ? "REJECTED"
        : bothApproved
        ? "APPROVED"
        : "NOT_SUBMITTED";

    const updated: AttendanceRecord = {
      ...record,
      loginTime: newLoginTime,
      submittedLoginTime: newSubmittedLoginTime,
      loginApprovalStatus: newLoginStatus,
      loginRejectionReason: newLoginReason,
      loginReviewedBy: newLoginReviewedBy,
      loginReviewedAt: newLoginReviewedAt,

      logoutTime: newLogoutTime,
      submittedLogoutTime: newSubmittedLogoutTime,
      logoutApprovalStatus: newLogoutStatus,
      logoutRejectionReason: newLogoutReason,
      logoutReviewedBy: newLogoutReviewedBy,
      logoutReviewedAt: newLogoutReviewedAt,

      hoursWorked: hours,
      timeApprovalStatus: overallStatus,
      updatedAt: nowIso,
    };

    records[index] = updated;
    if (this.isSupabaseConfigured()) {
      return this.saveSupabaseRecord(updated);
    }
    this.saveStoredRecords(records);
    return updated;
  }

  /**
   * Direct creation by HR / Admin
   */
  public static async createAttendance(
    input: CreateAttendanceInput,
    userRole: string,
    staffMeta?: { code: string; name: string; dept: string; userId?: string | null }
  ): Promise<AttendanceRecord> {
    if (userRole !== "ADMIN / HR") {
      throw new Error("Access Denied: Only HR / Admin can create attendance records directly.");
    }

    const validation = validateAttendanceInput(input);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const records = this.isSupabaseConfigured()
      ? await this.getAttendanceRecords()
      : this.getStoredRecords();
    const exists = records.some(
      (r) => r.employeeId === input.employeeId && r.attendanceDate === input.attendanceDate
    );
    if (exists) {
      throw new Error("An attendance record already exists for this employee on this date.");
    }

    const hours = calculateWorkingHours(
      input.mode,
      input.mode === "Leave" ? null : input.loginTime,
      input.mode === "Leave" ? null : input.logoutTime
    );

    const newRecord: AttendanceRecord = {
      id: crypto.randomUUID ? crypto.randomUUID() : `att-${Date.now()}`,
      employeeId: input.employeeId,
      employeeUserId: staffMeta?.userId ?? undefined,
      empCode: staffMeta?.code || "G3D-EMP-001",
      employeeName: staffMeta?.name || "Employee",
      department: staffMeta?.dept || "Metal 3D Printing (DMLS)",
      attendanceDate: input.attendanceDate,
      mode: input.mode,
      loginTime: input.mode === "Leave" ? null : input.loginTime || null,
      logoutTime: input.mode === "Leave" ? null : input.logoutTime || null,
      hoursWorked: hours,
      submittedLoginTime: input.loginTime || null,
      submittedLogoutTime: input.logoutTime || null,
      loginApprovalStatus: "APPROVED",
      logoutApprovalStatus: "APPROVED",
      timeApprovalStatus: "APPROVED",
      dailyUpdateSent: input.dailyUpdateSent || false,
      notes: input.notes || "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    records.unshift(newRecord);
    if (this.isSupabaseConfigured()) {
      return this.saveSupabaseRecord(newRecord);
    }
    this.saveStoredRecords(records);
    return newRecord;
  }

  /**
   * Direct update of attendance mode, times or notes by HR / Admin
   */
  public static async updateAttendance(
    id: string,
    updates: UpdateAttendanceInput,
    userRole: string
  ): Promise<AttendanceRecord> {
    if (userRole !== "ADMIN / HR") {
      throw new Error("Access Denied: Only HR / Admin can modify attendance records.");
    }

    const records = this.isSupabaseConfigured()
      ? await this.getAttendanceRecords()
      : this.getStoredRecords();
    const index = records.findIndex((r) => r.id === id);
    if (index === -1) {
      throw new Error("Attendance record not found.");
    }

    const existing = records[index];
    const mode = updates.mode !== undefined ? updates.mode : existing.mode;
    const loginTime =
      mode === "Leave"
        ? null
        : updates.loginTime !== undefined
        ? updates.loginTime
        : existing.loginTime;
    const logoutTime =
      mode === "Leave"
        ? null
        : updates.logoutTime !== undefined
        ? updates.logoutTime
        : existing.logoutTime;

    const validation = validateAttendanceInput({
      employeeId: existing.employeeId,
      attendanceDate: existing.attendanceDate,
      mode,
      loginTime,
      logoutTime,
    });

    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const hoursWorked = calculateWorkingHours(mode, loginTime, logoutTime);

    const updated: AttendanceRecord = {
      ...existing,
      ...updates,
      mode,
      loginTime,
      logoutTime,
      submittedLoginTime: updates.loginTime !== undefined ? updates.loginTime : existing.submittedLoginTime,
      submittedLogoutTime: updates.logoutTime !== undefined ? updates.logoutTime : existing.submittedLogoutTime,
      loginApprovalStatus: updates.loginTime !== undefined ? "APPROVED" : existing.loginApprovalStatus,
      logoutApprovalStatus: updates.logoutTime !== undefined ? "APPROVED" : existing.logoutApprovalStatus,
      loginRejectionReason: updates.loginTime !== undefined ? null : existing.loginRejectionReason,
      logoutRejectionReason: updates.logoutTime !== undefined ? null : existing.logoutRejectionReason,
      hoursWorked,
      timeApprovalStatus: "APPROVED",
      updatedAt: new Date().toISOString(),
    };

    records[index] = updated;
    if (this.isSupabaseConfigured()) {
      return this.saveSupabaseRecord(updated);
    }
    this.saveStoredRecords(records);
    return updated;
  }

  /**
   * Delete attendance entry (HR / Admin only)
   */
  public static async deleteAttendance(id: string, userRole: string): Promise<void> {
    if (userRole !== "ADMIN / HR") {
      throw new Error("Access Denied: Only HR / Admin can delete attendance records.");
    }

    if (this.isSupabaseConfigured()) {
      const { error } = await this.getSupabaseClient()
        .from("attendance")
        .delete()
        .eq("id", id);
      if (error) {
        throw new Error(`Failed to delete attendance record: ${error.message}`);
      }
      return;
    }

    let records = this.getStoredRecords();
    records = records.filter((r) => r.id !== id);
    this.saveStoredRecords(records);
  }
}
