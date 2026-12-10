"use client";

import * as React from "react";
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Search,
  Filter,
  Plus,
  Building2,
  Home,
  CalendarOff,
  Clock,
  ShieldCheck,
  FileText,
  CheckCircle2,
  AlertTriangle,
  LogIn,
  LogOut,
  Sparkles,
  Lock,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { AttendanceRecord, AttendanceMode, TimeApprovalStatus } from "@/features/attendance/attendance.types";
import { AttendanceService } from "@/features/attendance/attendance.service";
import { computeAttendanceSummary } from "@/features/attendance/attendance.utils";
import { exportAttendanceToExcel, exportAttendanceToCSV } from "@/lib/excel-export";
import { DEPARTMENTS, Employee } from "@/features/employees/employee.types";
import { EmployeeService } from "@/features/employees/employee.service";
import { AttendanceRegister } from "@/components/attendance/AttendanceRegister";
import { CreateAttendanceDialog } from "@/components/attendance/CreateAttendanceDialog";
import { SubmitTimeDialog } from "@/components/attendance/SubmitTimeDialog";

export default function AttendancePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [records, setRecords] = React.useState<AttendanceRecord[]>([]);
  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [selectedDept, setSelectedDept] = React.useState("All");
  const [selectedMode, setSelectedMode] = React.useState("All");
  const [selectedDate, setSelectedDate] = React.useState("");
  const [verificationFilter, setVerificationFilter] = React.useState<string>("All");

  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [showSubmitTimeModal, setShowSubmitTimeModal] = React.useState(false);

  // Quick punch card state for the logged-in employee
  const [quickLoginTime, setQuickLoginTime] = React.useState("09:00");
  const [quickLogoutTime, setQuickLogoutTime] = React.useState("18:00");
  const [quickMode, setQuickMode] = React.useState<AttendanceMode>("Office");
  const [punchSubmitting, setPunchSubmitting] = React.useState(false);
  const [punchFeedback, setPunchFeedback] = React.useState("");

  const loadData = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [attData, empData] = await Promise.all([
        AttendanceService.getAttendanceRecords({
          search,
          department: selectedDept,
          mode: selectedMode,
          date: selectedDate || undefined,
        }),
        EmployeeService.getEmployees({ status: "active" }),
      ]);
      setRecords(attData);
      setEmployees(empData);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Failed to load attendance records."
      );
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadData();
  }, [search, selectedDept, selectedMode, selectedDate]);

  const summary = React.useMemo(() => computeAttendanceSummary(records), [records]);

  // Find user's today attendance record
  const todayStr = React.useMemo(() => new Date().toISOString().split("T")[0], []);
  const userTodayRecord = records.find(
    (r) => (r.employeeId === user?.id || r.empCode === user?.employeeId) && r.attendanceDate === todayStr
  );

  React.useEffect(() => {
    if (userTodayRecord) {
      if (userTodayRecord.submittedLoginTime || userTodayRecord.loginTime) {
        setQuickLoginTime(userTodayRecord.submittedLoginTime || userTodayRecord.loginTime || "09:00");
      }
      if (userTodayRecord.submittedLogoutTime || userTodayRecord.logoutTime) {
        setQuickLogoutTime(userTodayRecord.submittedLogoutTime || userTodayRecord.logoutTime || "18:00");
      }
      if (userTodayRecord.mode) {
        setQuickMode(userTodayRecord.mode);
      }
    }
  }, [userTodayRecord]);

  // Filter records by verification status if selected
  const displayRecords = React.useMemo(() => {
    if (verificationFilter === "All") return records;
    if (verificationFilter === "LOGIN_PENDING") {
      return records.filter((r) => r.loginApprovalStatus === "PENDING");
    }
    if (verificationFilter === "LOGOUT_PENDING") {
      return records.filter((r) => r.logoutApprovalStatus === "PENDING");
    }
    return records.filter((r) => r.timeApprovalStatus === verificationFilter);
  }, [records, verificationFilter]);

  const handleUpdateRecord = async (id: string, updates: Partial<AttendanceRecord>) => {
    if (!isAdmin || !user) return;
    const updated = await AttendanceService.updateAttendance(id, updates, user.role);
    setRecords((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleDeleteRecord = async (id: string) => {
    if (!isAdmin || !user) return;
    await AttendanceService.deleteAttendance(id, user.role);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRecordCreated = (newRecord: AttendanceRecord) => {
    setRecords((prev) => [newRecord, ...prev]);
  };

  const handleTimeSubmitted = (submittedRecord: AttendanceRecord) => {
    setRecords((prev) => {
      const existingIdx = prev.findIndex((r) => r.id === submittedRecord.id);
      if (existingIdx !== -1) {
        const copy = [...prev];
        copy[existingIdx] = submittedRecord;
        return copy;
      }
      return [submittedRecord, ...prev];
    });
  };

  const handleEmployeeSubmitTime = async (
    record: AttendanceRecord,
    type: "login" | "logout",
    timeValue: string
  ) => {
    if (!user) return;
    try {
      const updated = await AttendanceService.submitEmployeeTime(
        user.id,
        { code: user.employeeId, name: user.fullName, dept: user.department },
        {
          attendanceDate: record.attendanceDate,
          mode: record.mode,
          submitType: type,
          loginTime: type === "login" ? timeValue : record.submittedLoginTime,
          logoutTime: type === "logout" ? timeValue : record.submittedLogoutTime,
          dailyUpdateSent: record.dailyUpdateSent,
          notes: record.notes,
        },
        user.role
      );
      setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err: any) {
      alert(err?.message || "Cannot change attendance time.");
    }
  };

  const handleQuickPunch = async (type: "login" | "logout") => {
    if (!user) return;
    const isLoginLocked =
      !isAdmin &&
      (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
        userTodayRecord?.loginApprovalStatus === "REJECTED");
    const isLogoutLocked =
      !isAdmin &&
      (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
        userTodayRecord?.logoutApprovalStatus === "REJECTED");

    if (type === "login" && isLoginLocked) {
      alert("Clock-in time has already been reviewed by HR and cannot be modified.");
      return;
    }
    if (type === "logout" && isLogoutLocked) {
      alert("Clock-out time has already been reviewed by HR and cannot be modified.");
      return;
    }

    setPunchSubmitting(true);
    setPunchFeedback("");
    try {
      const updated = await AttendanceService.submitEmployeeTime(
        user.id,
        { code: user.employeeId, name: user.fullName, dept: user.department },
        {
          attendanceDate: todayStr,
          mode: quickMode,
          submitType: type,
          loginTime: type === "login" ? quickLoginTime : userTodayRecord?.submittedLoginTime,
          logoutTime: type === "logout" ? quickLogoutTime : userTodayRecord?.submittedLogoutTime,
          dailyUpdateSent: true,
        },
        user.role
      );
      handleTimeSubmitted(updated);
      setPunchFeedback(
        `${type === "login" ? "Morning Login" : "Evening Logout"} time submitted for HR verification!`
      );
      setTimeout(() => setPunchFeedback(""), 4000);
    } catch (err: any) {
      alert(err?.message || "Failed to submit punch.");
    } finally {
      setPunchSubmitting(false);
    }
  };

  const handleJudgeTime = async (
    recordId: string,
    target: "login" | "logout" | "both",
    isApproved: boolean,
    rejectionReason?: string
  ) => {
    if (!isAdmin || !user) return;
    const updated = await AttendanceService.judgeEmployeeTime(
      recordId,
      target,
      isApproved,
      user.fullName || "HR Admin",
      user.role,
      rejectionReason
    );
    setRecords((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
  };

  const handleResetRejectedTime = async (
    recordId: string,
    target: "login" | "logout" | "both",
    correctedTime?: string
  ) => {
    if (!isAdmin || !user) return;
    try {
      const updated = await AttendanceService.resetRejectedTime(
        recordId,
        target,
        user.fullName || "HR Admin",
        user.role,
        correctedTime
      );
      setRecords((prev) => prev.map((r) => (r.id === recordId ? updated : r)));
    } catch (err: any) {
      alert(err?.message || "Failed to reset attendance time.");
    }
  };

  return (
    <div className="space-y-6">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {loadError}
        </div>
      )}

      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">Attendance Register</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                Live Register
              </span>
              {isAdmin && summary.pendingApprovalCount > 0 && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30 animate-pulse">
                  {summary.pendingLoginCount} Login &bull; {summary.pendingLogoutCount} Logout Pending
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live spreadsheet register. Modes:{" "}
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">Office</span>,{" "}
              <span className="font-semibold text-blue-500">WFH</span>, and{" "}
              <span className="font-semibold text-amber-500">Leave</span>.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted shadow-sm transition-colors disabled:opacity-50"
            title="Refresh attendance records"
          >
            <RefreshCw className={`h-3.5 w-3.5${loading ? " animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          {/* Employee Clock In / Out Action */}
          <button
            onClick={() => setShowSubmitTimeModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs font-bold hover:bg-primary hover:text-white shadow-sm transition-all"
            title="Open time entry modal"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Clock In / Out Modal</span>
          </button>

          {/* Export to Excel (.xlsx) */}
          <button
            onClick={() => exportAttendanceToExcel(records)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted shadow-sm transition-colors"
            title="Download formatted spreadsheet (.xlsx)"
          >
            <Download className="h-3.5 w-3.5 text-emerald-500" />
            <span>Export Excel</span>
          </button>

          {/* Export to CSV */}
          <button
            onClick={() => exportAttendanceToCSV(records)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted shadow-sm transition-colors"
            title="Download raw CSV file"
          >
            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
            <span>CSV</span>
          </button>

          {/* HR/Admin Log Entry Action */}
          {isAdmin ? (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Log Attendance (HR)</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-muted/40 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
              <span>Read-Only Register</span>
            </div>
          )}
        </div>
      </div>

      {/* Requirement 1: Each employee must be able to enter their own login and logout time */}
      {user && (
        <div className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <span>Enter Your Shift Times (Today: {todayStr})</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                    {user.fullName} ({user.employeeId})
                  </span>
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  Enter your morning login time when arriving, and your evening logout time before departing.
                </p>
              </div>
            </div>

            {punchFeedback && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20 animate-fade-in">
                ✓ {punchFeedback}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end text-xs">
            {/* Mode selection */}
            <div className="space-y-1">
              <label className="font-semibold text-muted-foreground text-[11px]">Work Mode</label>
              <select
                value={quickMode}
                onChange={(e) => setQuickMode(e.target.value as AttendanceMode)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="Office">Office (Bangalore Lab)</option>
                <option value="WFH">WFH (Remote)</option>
              </select>
            </div>

            {/* Morning Login Time */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-muted-foreground text-[11px]">Login Time (Morning)</label>
                {userTodayRecord?.loginApprovalStatus === "APPROVED" && (
                  <span className="text-[9px] text-emerald-500 font-mono flex items-center gap-0.5">
                    <CheckCircle2 className="h-2.5 w-2.5" /> Reviewed
                  </span>
                )}
                {userTodayRecord?.loginApprovalStatus === "REJECTED" && (
                  <span className="text-[9px] text-destructive font-mono flex items-center gap-0.5">
                    <AlertTriangle className="h-2.5 w-2.5" /> Rejected
                  </span>
                )}
                {userTodayRecord?.loginApprovalStatus === "PENDING" && (
                  <span className="text-[9px] text-amber-500 font-mono">Pending HR</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  disabled={
                    !isAdmin &&
                    (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
                      userTodayRecord?.loginApprovalStatus === "REJECTED")
                  }
                  value={quickLoginTime}
                  onChange={(e) => setQuickLoginTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                    !isAdmin &&
                    (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
                      userTodayRecord?.loginApprovalStatus === "REJECTED")
                      ? "opacity-60 cursor-not-allowed bg-muted/50"
                      : ""
                  }`}
                  title={
                    !isAdmin &&
                    (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
                      userTodayRecord?.loginApprovalStatus === "REJECTED")
                      ? "Clock-in reviewed by HR - locked from changes"
                      : "Enter morning login time"
                  }
                />
                <button
                  onClick={() => handleQuickPunch("login")}
                  disabled={
                    punchSubmitting ||
                    (!isAdmin &&
                      (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
                        userTodayRecord?.loginApprovalStatus === "REJECTED"))
                  }
                  className={`px-3 py-2 rounded-xl font-bold text-xs shadow-sm transition-colors shrink-0 flex items-center gap-1 ${
                    !isAdmin &&
                    (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
                      userTodayRecord?.loginApprovalStatus === "REJECTED")
                      ? "opacity-50 cursor-not-allowed bg-muted text-muted-foreground border border-border"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                  title={
                    !isAdmin &&
                    (userTodayRecord?.loginApprovalStatus === "APPROVED" ||
                      userTodayRecord?.loginApprovalStatus === "REJECTED")
                      ? "Clock-in reviewed by HR"
                      : "Submit your morning login time"
                  }
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Clock In</span>
                </button>
              </div>
            </div>

            {/* Evening Logout Time */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-muted-foreground text-[11px]">Logout Time (Evening)</label>
                {userTodayRecord?.logoutApprovalStatus === "APPROVED" && (
                  <span className="text-[9px] text-emerald-500 font-mono flex items-center gap-0.5">
                    <CheckCircle2 className="h-2.5 w-2.5" /> Reviewed
                  </span>
                )}
                {userTodayRecord?.logoutApprovalStatus === "REJECTED" && (
                  <span className="text-[9px] text-destructive font-mono flex items-center gap-0.5">
                    <AlertTriangle className="h-2.5 w-2.5" /> Rejected
                  </span>
                )}
                {userTodayRecord?.logoutApprovalStatus === "PENDING" && (
                  <span className="text-[9px] text-amber-500 font-mono">Pending HR</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="time"
                  disabled={
                    !isAdmin &&
                    (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
                      userTodayRecord?.logoutApprovalStatus === "REJECTED")
                  }
                  value={quickLogoutTime}
                  onChange={(e) => setQuickLogoutTime(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                    !isAdmin &&
                    (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
                      userTodayRecord?.logoutApprovalStatus === "REJECTED")
                      ? "opacity-60 cursor-not-allowed bg-muted/50"
                      : ""
                  }`}
                  title={
                    !isAdmin &&
                    (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
                      userTodayRecord?.logoutApprovalStatus === "REJECTED")
                      ? "Clock-out reviewed by HR - locked from changes"
                      : "Enter evening logout time"
                  }
                />
                <button
                  onClick={() => handleQuickPunch("logout")}
                  disabled={
                    punchSubmitting ||
                    (!isAdmin &&
                      (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
                        userTodayRecord?.logoutApprovalStatus === "REJECTED"))
                  }
                  className={`px-3 py-2 rounded-xl font-bold text-xs shadow-sm transition-colors shrink-0 flex items-center gap-1 ${
                    !isAdmin &&
                    (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
                      userTodayRecord?.logoutApprovalStatus === "REJECTED")
                      ? "opacity-50 cursor-not-allowed bg-muted text-muted-foreground border border-border"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
                  title={
                    !isAdmin &&
                    (userTodayRecord?.logoutApprovalStatus === "APPROVED" ||
                      userTodayRecord?.logoutApprovalStatus === "REJECTED")
                      ? "Clock-out reviewed by HR"
                      : "Submit your evening logout time"
                  }
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Clock Out</span>
                </button>
              </div>
            </div>

            {/* Current Day Status Pill */}
            <div className="p-2.5 rounded-xl border border-border bg-muted/30 text-[11px] space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                Today&apos;s Entry Status:
              </span>
              <p className="font-semibold text-foreground">
                {userTodayRecord
                  ? `${userTodayRecord.submittedLoginTime || userTodayRecord.loginTime || "--:--"} to ${
                      userTodayRecord.submittedLogoutTime || userTodayRecord.logoutTime || "--:--"
                    }`
                  : "Not Punched Yet"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                You can also edit your times directly in your row below.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* HR Pending Verification Alert Banner */}
      {isAdmin && summary.pendingApprovalCount > 0 && (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
            <div>
              <p className="font-bold text-foreground">
                Attendance times awaiting HR verification ({summary.pendingLoginCount} morning logins, {summary.pendingLogoutCount} evening logouts)
              </p>
              <p className="text-muted-foreground text-[11px]">
                You can independently verify or reject morning login and evening logout times directly in the table. Employees will automatically receive a notification upon verification.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {summary.pendingLoginCount > 0 && (
              <button
                onClick={() => setVerificationFilter(verificationFilter === "LOGIN_PENDING" ? "All" : "LOGIN_PENDING")}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 transition-colors"
              >
                {verificationFilter === "LOGIN_PENDING" ? "Clear" : `Pending Logins (${summary.pendingLoginCount})`}
              </button>
            )}
            {summary.pendingLogoutCount > 0 && (
              <button
                onClick={() => setVerificationFilter(verificationFilter === "LOGOUT_PENDING" ? "All" : "LOGOUT_PENDING")}
                className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 transition-colors"
              >
                {verificationFilter === "LOGOUT_PENDING" ? "Clear" : `Pending Logouts (${summary.pendingLogoutCount})`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">Office (Working)</span>
            <Building2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {summary.officeCount}
          </p>
          <span className="text-[10px] text-muted-foreground">DMLS & Labs</span>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">WFH (Remote)</span>
            <Home className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-blue-500">
            {summary.wfhCount}
          </p>
          <span className="text-[10px] text-muted-foreground">Design & Simulation</span>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">On Leave</span>
            <CalendarOff className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-amber-500">
            {summary.leaveCount}
          </p>
          <span className="text-[10px] text-muted-foreground">0.00 hrs logged</span>
        </div>

        <div className="p-4 rounded-2xl border border-border bg-card shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">Avg Hours / Shift</span>
            <Clock className="h-4 w-4 text-primary" />
          </div>
          <p className="text-2xl font-bold font-mono text-foreground">
            {summary.averageHours} hrs
          </p>
          <span className="text-[10px] text-muted-foreground">Approved shifts only</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-3 p-4 rounded-2xl border border-border bg-card shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* Department Filter */}
          <div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* Mode Filter */}
          <div>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="All">All Modes (Office, WFH, Leave)</option>
              <option value="Office">Office</option>
              <option value="WFH">WFH (Remote)</option>
              <option value="Leave">Leave</option>
            </select>
          </div>

          {/* Date Filter */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            {selectedDate && (
              <button
                onClick={() => setSelectedDate("")}
                className="text-[10px] text-muted-foreground hover:text-foreground px-2 py-1 rounded bg-muted whitespace-nowrap"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Verification Status Quick Filter Pills (HR Only) */}
        {isAdmin && (
          <div className="flex items-center gap-2 pt-2 border-t border-border/60 text-xs">
            <span className="text-[11px] font-semibold text-muted-foreground">HR Verification View:</span>
            {[
              { id: "All", label: "All Registers" },
              { id: "LOGIN_PENDING", label: `Pending Logins (${summary.pendingLoginCount})` },
              { id: "LOGOUT_PENDING", label: `Pending Logouts (${summary.pendingLogoutCount})` },
              { id: "APPROVED", label: "Fully Verified" },
              { id: "REJECTED", label: "Rejected" },
            ].map((pill) => (
              <button
                key={pill.id}
                onClick={() => setVerificationFilter(pill.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  verificationFilter === pill.id
                    ? "bg-primary text-white font-bold"
                    : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Excel-Like Interactive Attendance Register Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Loading attendance registers...</p>
        </div>
      ) : (
        <AttendanceRegister
          records={displayRecords}
          canEdit={isAdmin}
          currentUserId={user?.id}
          currentUserEmpCode={user?.employeeId}
          onUpdateRecord={handleUpdateRecord}
          onDeleteRecord={handleDeleteRecord}
          onJudgeTime={handleJudgeTime}
          onResetRejectedTime={handleResetRejectedTime}
          onEmployeeSubmitTime={handleEmployeeSubmitTime}
        />
      )}

      {/* Employee Clock In / Out Submit Time Modal */}
      {user && (
        <SubmitTimeDialog
          isOpen={showSubmitTimeModal}
          onClose={() => setShowSubmitTimeModal(false)}
          employee={{
            id: user.id,
            employeeId: user.employeeId || "G3D-EMP-001",
            fullName: user.fullName || "Employee",
            department: user.department || "Tech Department",
          }}
          existingRecord={userTodayRecord}
          onTimeSubmitted={handleTimeSubmitted}
          userRole={user.role}
        />
      )}

      {/* Log Attendance Dialog (HR Direct Entry) */}
      <CreateAttendanceDialog
        isOpen={showCreateModal}
        employees={employees}
        onClose={() => setShowCreateModal(false)}
        onRecordCreated={handleRecordCreated}
        userRole={user?.role || "EMPLOYEE"}
      />
    </div>
  );
}
