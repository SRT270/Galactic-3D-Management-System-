"use client";

import * as React from "react";
import { AttendanceRecord, AttendanceMode } from "@/features/attendance/attendance.types";
import {
  Clock,
  Check,
  X,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  LogIn,
  LogOut,
  Edit3,
  RotateCcw,
} from "lucide-react";

interface AttendanceRegisterProps {
  records: AttendanceRecord[];
  canEdit: boolean;
  currentUserId?: string;
  currentUserEmpCode?: string;
  onUpdateRecord: (id: string, updates: Partial<AttendanceRecord>) => Promise<void>;
  onDeleteRecord?: (id: string) => Promise<void>;
  onJudgeTime?: (
    recordId: string,
    target: "login" | "logout" | "both",
    isApproved: boolean,
    rejectionReason?: string
  ) => Promise<void>;
  onResetRejectedTime?: (
    recordId: string,
    target: "login" | "logout" | "both",
    correctedTime?: string
  ) => Promise<void>;
  onEmployeeSubmitTime?: (
    record: AttendanceRecord,
    type: "login" | "logout",
    timeValue: string
  ) => Promise<void>;
}

export function AttendanceRegister({
  records,
  canEdit,
  currentUserId,
  currentUserEmpCode,
  onUpdateRecord,
  onDeleteRecord,
  onJudgeTime,
  onResetRejectedTime,
  onEmployeeSubmitTime,
}: AttendanceRegisterProps) {
  const [activeNotesId, setActiveNotesId] = React.useState<string | null>(null);
  const [notesDraft, setNotesDraft] = React.useState<string>("");

  // Rejection modal state for HR
  const [rejectingRecord, setRejectingRecord] = React.useState<{
    record: AttendanceRecord;
    target: "login" | "logout" | "both";
  } | null>(null);
  const [rejectionReason, setRejectionReason] = React.useState<string>("");
  const [judgingInProgress, setJudgingInProgress] = React.useState<boolean>(false);

  // Inline editing / resetting of rejected clock times by HR
  const [editingLoginId, setEditingLoginId] = React.useState<string | null>(null);
  const [editLoginDraft, setEditLoginDraft] = React.useState<string>("09:00");
  const [editingLogoutId, setEditingLogoutId] = React.useState<string | null>(null);
  const [editLogoutDraft, setEditLogoutDraft] = React.useState<string>("18:00");
  const todayDate = new Date().toISOString().split('T')[0];
  const isCurrentDay = (dateStr: string) => new Date(dateStr).toISOString().split('T')[0] === todayDate;

  if (records.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-muted-foreground">
        No attendance entries found for the selected period or filter.
      </div>
    );
  }

      const handleModeChange = async (record: AttendanceRecord, newMode: AttendanceMode) => {
      // Allow HR/Admin (canEdit) to edit any row, employees only their own row for current day
      const isMyRow =
        (currentUserId && record.employeeId === currentUserId) ||
        (currentUserEmpCode && record.empCode === currentUserEmpCode);
      if (!(canEdit || (isMyRow && isCurrentDay(record.attendanceDate)))) {
        // guard against unauthorized changes
        alert('You do not have permission to change attendance mode for this record.');
        return;
      }

    try {
      await onUpdateRecord(record.id, {
        mode: newMode,
        loginTime: newMode === "Leave" ? null : record.loginTime || "09:00",
        logoutTime: newMode === "Leave" ? null : record.logoutTime || "18:00",
      });
    } catch (err: any) {
      alert(err?.message || "Failed to update attendance mode.");
    }
  };

  const handleTimeChange = async (
    record: AttendanceRecord,
    type: "login" | "logout",
    value: string
  ) => {
    try {
      if (type === "logout") {
        const loginVal = record.loginTime || record.submittedLoginTime || "";
        if (loginVal && value && value < loginVal) {
          alert('Clock out time cannot be before clock in time.');
          return;
        }
      }
      if (type === "login") {
        const logoutVal = record.logoutTime || record.submittedLogoutTime || "";
        if (logoutVal && value && value > logoutVal) {
          alert('Clock in time cannot be after clock out time.');
          return;
        }
      }
      await onUpdateRecord(record.id, {
        [type === "login" ? "loginTime" : "logoutTime"]: value || null,
      });
    } catch (err: any) {
      alert(err?.message || "Invalid time entry.");
    }
  };

  const handleEmployeeOwnTimeChange = async (
    record: AttendanceRecord,
    type: "login" | "logout",
    value: string
  ) => {
    if (!onEmployeeSubmitTime) return;
    try {
      if (type === "logout") {
        const loginVal = record.loginTime || record.submittedLoginTime || "";
        if (loginVal && value && value < loginVal) {
          alert('Clock out time cannot be before clock in time.');
          return;
        }
      }
      if (type === "login") {
        const logoutVal = record.logoutTime || record.submittedLogoutTime || "";
        if (logoutVal && value && value > logoutVal) {
          alert('Clock in time cannot be after clock out time.');
          return;
        }
      }
      await onEmployeeSubmitTime(record, type, value);
    } catch (err: any) {
      alert(err?.message || "Failed to submit time.");
    }
  };

  const handleDailyUpdateToggle = async (record: AttendanceRecord) => {
    try {
      await onUpdateRecord(record.id, {
        dailyUpdateSent: !record.dailyUpdateSent,
      });
    } catch (err: any) {
      alert(err?.message || "Failed to update status.");
    }
  };

  const saveNotes = async (record: AttendanceRecord) => {
    try {
      await onUpdateRecord(record.id, { notes: notesDraft });
      setActiveNotesId(null);
    } catch (err: any) {
      alert(err?.message || "Failed to save notes.");
    }
  };

  const handleJudgeTrue = async (record: AttendanceRecord, target: "login" | "logout" | "both") => {
    if (!onJudgeTime) return;
    try {
      setJudgingInProgress(true);
      await onJudgeTime(record.id, target, true);
    } catch (err: any) {
      alert(err?.message || "Failed to verify attendance time.");
    } finally {
      setJudgingInProgress(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!onJudgeTime || !rejectingRecord) return;
    try {
      setJudgingInProgress(true);
      await onJudgeTime(
        rejectingRecord.record.id,
        rejectingRecord.target,
        false,
        rejectionReason.trim() ||
          `${
            rejectingRecord.target === "login"
              ? "Login"
              : rejectingRecord.target === "logout"
              ? "Logout"
              : "Shift"
          } time judged inaccurate / rejected by HR.`
      );
      setRejectingRecord(null);
      setRejectionReason("");
    } catch (err: any) {
      alert(err?.message || "Failed to reject attendance time.");
    } finally {
      setJudgingInProgress(false);
    }
  };

  const handleResetTime = async (
    record: AttendanceRecord,
    target: "login" | "logout" | "both"
  ) => {
    if (!onResetRejectedTime) return;
    try {
      setJudgingInProgress(true);
      await onResetRejectedTime(record.id, target);
    } catch (err: any) {
      alert(err?.message || "Failed to reset attendance time.");
    } finally {
      setJudgingInProgress(false);
    }
  };

  const handleSaveCorrectedTime = async (
    record: AttendanceRecord,
    target: "login" | "logout",
    correctedTime: string
  ) => {
    if (!onResetRejectedTime) return;
    if (!correctedTime) {
      alert("Please provide a valid time.");
      return;
    }
    try {
      setJudgingInProgress(true);
      await onResetRejectedTime(record.id, target, correctedTime);
      if (target === "login") setEditingLoginId(null);
      if (target === "logout") setEditingLogoutId(null);
    } catch (err: any) {
      alert(err?.message || "Failed to save corrected time.");
    } finally {
      setJudgingInProgress(false);
    }
  };

  const myRejectedRecords = !canEdit
    ? records.filter(
        (r) =>
          ((currentUserId && r.employeeId === currentUserId) ||
            (currentUserEmpCode && r.empCode === currentUserEmpCode)) &&
          (r.loginApprovalStatus === "REJECTED" ||
            r.logoutApprovalStatus === "REJECTED")
      )
    : [];

  return (
    <div className="space-y-3">
      {/* Alert banner for employee whose attendance was rejected */}
      {myRejectedRecords.length > 0 && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs animate-fade-in shadow-sm">
          <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
          <div className="flex-1">
            <span className="font-bold">Attention Required:</span> You have{" "}
            <span className="font-bold">{myRejectedRecords.length}</span> attendance record(s) with
            clock time rejected by HR (highlighted in red below). Please contact HR/Admin to reset
            or correct your punch time.
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        {/* Table Container with horizontal scrolling and sticky header */}
      <div className="overflow-x-auto max-h-[700px] relative">
        <table className="w-full text-left border-collapse text-xs font-sans">
          {/* Header Row: Verification Status column ONLY shown to HR/Admin (canEdit) */}
          <thead className="sticky top-0 z-20 bg-muted/90 backdrop-blur-md border-b border-border text-[11px] font-bold text-foreground uppercase tracking-wider">
            <tr>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap">Date</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap">Employee ID</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap">Employee Name</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap">Department</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap text-center">Mode</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap text-center">Login Time</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap text-center">Logout Time</th>
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap text-center">Hours Worked</th>
              {/* Requirement: Verification Status is strictly HR/Admin only */}
              {canEdit && (
                <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap text-center">
                  Verification Status
                </th>
              )}
              <th className="py-3 px-3.5 border-r border-border/60 whitespace-nowrap text-center">Daily Update</th>
              <th className="py-3 px-3.5 border-r border-border/60 min-w-[200px]">Notes</th>
              {canEdit && <th className="py-3 px-2 text-center w-10">Act</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {records.map((r) => {
              const isLeave = r.mode === "Leave";
              const isLoginPending = r.loginApprovalStatus === "PENDING";
              const isLogoutPending = r.logoutApprovalStatus === "PENDING";
              const isLoginApproved = r.loginApprovalStatus === "APPROVED";
              const isLogoutApproved = r.logoutApprovalStatus === "APPROVED";
              const isLoginRejected = r.loginApprovalStatus === "REJECTED";
              const isLogoutRejected = r.logoutApprovalStatus === "REJECTED";

              // Check if this row belongs to the currently logged in employee
              const isMyRow =
                (currentUserId && r.employeeId === currentUserId) ||
                (currentUserEmpCode && r.empCode === currentUserEmpCode);

              // Check if clock time was rejected for this employee's own row
              const isMyRejected = isMyRow && (isLoginRejected || isLogoutRejected);

              return (
                <tr
                  key={r.id}
                  className={`hover:bg-muted/40 transition-colors ${
                    isMyRejected
                      ? "bg-destructive/[0.08] dark:bg-destructive/[0.14] border-l-4 border-l-destructive shadow-sm"
                      : isMyRow
                      ? "bg-primary/[0.04] font-medium"
                      : isLoginPending || isLogoutPending
                      ? canEdit
                        ? "bg-amber-500/[0.04]"
                        : ""
                      : isLeave
                      ? "bg-amber-500/[0.03]"
                      : ""
                  }`}
                >
                  {/* 1. Date */}
                  <td className="py-2.5 px-3.5 font-mono text-muted-foreground whitespace-nowrap border-r border-border/40">
                    <div className="flex items-center gap-1.5">
                      <span>{r.attendanceDate}</span>
                      {isMyRejected ? (
                        <span
                          className="inline-flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-destructive/15 text-destructive border border-destructive/30"
                          title={
                            isLoginRejected && isLogoutRejected
                              ? "Login and Logout times rejected by HR"
                              : isLoginRejected
                              ? "Login time rejected by HR"
                              : "Logout time rejected by HR"
                          }
                        >
                          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                          <span>Rejected</span>
                        </span>
                      ) : isMyRow ? (
                        <span className="text-[9px] font-mono px-1 rounded bg-primary/10 text-primary border border-primary/20">
                          You
                        </span>
                      ) : null}
                    </div>
                  </td>

                  {/* 2. Employee ID */}
                  <td className="py-2.5 px-3.5 font-mono font-bold text-primary whitespace-nowrap border-r border-border/40">
                    {r.empCode}
                  </td>

                  {/* 3. Employee Name */}
                  <td className="py-2.5 px-3.5 font-medium text-foreground whitespace-nowrap border-r border-border/40">
                    {r.employeeName}
                  </td>

                  {/* 4. Department */}
                  <td className="py-2.5 px-3.5 text-muted-foreground whitespace-nowrap border-r border-border/40">
                    {r.department}
                  </td>

                  {/* 5. Mode Dropdown (Editable by HR or the employee for their own row) */}
                  <td className="py-2.5 px-3.5 text-center whitespace-nowrap border-r border-border/40">
                    {canEdit ? (
                      <select
                        value={r.mode}
                        onChange={(e) => handleModeChange(r, e.target.value as AttendanceMode)}
                        className={`text-[11px] font-mono font-bold px-2 py-1 rounded-lg border focus:outline-none cursor-pointer transition-colors ${
                          r.mode === "Office"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : r.mode === "WFH"
                            ? "bg-blue-500/10 text-blue-500 border-blue-500/30"
                            : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                        }`}
                      >
                        <option value="Office">Office</option>
                        <option value="WFH">WFH</option>
                        <option value="Leave">Leave Too</option>
                      </select>
                    ) : (
                      <span
                        className={`inline-block text-[11px] font-mono font-bold px-2.5 py-0.5 rounded border ${
                          r.mode === "Office"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            : r.mode === "WFH"
                            ? "bg-blue-500/10 text-blue-500 border-blue-500/30"
                            : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                        }`}
                      >
                        {r.mode}
                      </span>
                    )}
                  </td>

                  {/* 6. Login Time (Editable by Employee for their own row, or verified by HR) */}
                  <td className="py-2.5 px-3.5 text-center whitespace-nowrap border-r border-border/40 font-mono">
                    {isLeave ? (
                      <span className="text-muted-foreground/50">-</span>
                    ) : canEdit ? (
                      /* HR View: allows separate verification of Login Time */
                      isLoginPending ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="text-amber-500 font-bold">
                            {r.submittedLoginTime || "09:00"}
                          </span>
                          <button
                            onClick={() => handleJudgeTrue(r, "login")}
                            disabled={judgingInProgress}
                            className="p-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                            title="Verify Login Time (True)"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => {
                              setRejectingRecord({ record: r, target: "login" });
                              setRejectionReason("");
                            }}
                            disabled={judgingInProgress}
                            className="p-1 rounded bg-destructive hover:bg-destructive/90 text-white shadow-sm"
                            title="Reject Login Time (False)"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : isLoginApproved ? (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="time"
                            value={r.loginTime || ""}
                            onChange={(e) => handleTimeChange(r, "login", e.target.value)}
                            className="bg-transparent border border-border hover:border-primary/50 focus:border-primary rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none"
                          />
                          <span title="Login Verified">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                          </span>
                        </div>
                      ) : isLoginRejected ? (
                        editingLoginId === r.id ? (
                          /* Active inline editor for HR/Admin to edit the rejected login time */
                          <div className="flex items-center justify-center gap-1 animate-fade-in">
                            <input
                              type="time"
                              value={editLoginDraft}
                              onChange={(e) => setEditLoginDraft(e.target.value)}
                              className="bg-card border border-primary text-foreground rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none shadow-sm"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveCorrectedTime(r, "login", editLoginDraft)}
                              disabled={judgingInProgress}
                              className="p-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                              title="Save & verify corrected login time"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => setEditingLoginId(null)}
                              className="p-1 rounded hover:bg-muted text-muted-foreground"
                              title="Cancel"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          /* Rejected login time view for HR/Admin: displays rejected time with Edit and Reset buttons */
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className="text-destructive font-medium text-[11px] line-through cursor-help"
                              title={r.loginRejectionReason || "Login judged false / rejected by HR"}
                            >
                              {r.submittedLoginTime || "Rejected"}
                            </span>
                            <button
                              onClick={() => {
                                setEditingLoginId(r.id);
                                setEditLoginDraft(r.submittedLoginTime || "09:00");
                              }}
                              className="p-1 rounded bg-muted/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                              title="Edit rejected clock time"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleResetTime(r, "login")}
                              disabled={judgingInProgress}
                              className="p-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 transition-colors"
                              title="Reset rejected clock time (allows employee to re-submit)"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                          </div>
                        )
                      ) : (
                        <input
                          type="time"
                          value={r.loginTime || ""}
                          onChange={(e) => handleTimeChange(r, "login", e.target.value)}
                          className="bg-transparent border border-border hover:border-primary/50 focus:border-primary rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none"
                        />
                      )
                    ) : isMyRow ? (
                      /* Employee View for their OWN row: Direct Login Time Entry (Highlighted when rejected) */
                      isLoginRejected ? (
                        <div
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-destructive/15 text-destructive border border-destructive/40 shadow-sm font-semibold animate-fade-in"
                          title={
                            r.loginRejectionReason
                              ? `Login Rejected by HR: ${r.loginRejectionReason}`
                              : "Your morning login time was rejected by HR. Please contact HR to reset or correct."
                          }
                        >
                          <AlertTriangle className="h-3 w-3 shrink-0 text-destructive" />
                          <span className="line-through opacity-85 font-mono">{r.submittedLoginTime || "--:--"}</span>
                          <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-destructive text-white px-1.5 py-0.5 rounded shadow-xs">
                            Rejected
                          </span>
                        </div>
                      ) : isLoginApproved ? (
                        <span className="font-semibold text-foreground">
                          {r.loginTime || r.submittedLoginTime || "--:--"}
                        </span>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="time"
                            value={r.submittedLoginTime || r.loginTime || ""}
                            onChange={(e) => handleEmployeeOwnTimeChange(r, "login", e.target.value)}
                            className="bg-primary/5 border border-primary/40 hover:border-primary focus:border-primary rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none text-foreground"
                            title="Enter your morning login time"
                          />
                        </div>
                      )
                    ) : (
                      /* Employee View for peer rows: Clean read-only */
                      <span>{r.loginTime || r.submittedLoginTime || "-"}</span>
                    )}
                  </td>

                  {/* 7. Logout Time (Editable by Employee for their own row, or verified by HR) */}
                  <td className="py-2.5 px-3.5 text-center whitespace-nowrap border-r border-border/40 font-mono">
                    {isLeave ? (
                      <span className="text-muted-foreground/50">-</span>
                    ) : canEdit ? (
                      /* HR View: allows separate verification of Logout Time */
                      isLogoutPending ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="text-amber-500 font-bold">
                            {r.submittedLogoutTime || "18:00"}
                          </span>
                          <button
                            onClick={() => handleJudgeTrue(r, "logout")}
                            disabled={judgingInProgress}
                            className="p-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                            title="Verify Logout Time (True)"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => {
                              setRejectingRecord({ record: r, target: "logout" });
                              setRejectionReason("");
                            }}
                            disabled={judgingInProgress}
                            className="p-1 rounded bg-destructive hover:bg-destructive/90 text-white shadow-sm"
                            title="Reject Logout Time (False)"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : isLogoutApproved ? (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="time"
                            min={r.loginTime || r.submittedLoginTime || undefined}
                            value={r.logoutTime || ""}
                            onChange={(e) => handleTimeChange(r, "logout", e.target.value)}
                            className="bg-transparent border border-border hover:border-primary/50 focus:border-primary rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none"
                          />
                          <span title="Logout Verified">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                          </span>
                        </div>
                      ) : isLogoutRejected ? (
                        editingLogoutId === r.id ? (
                          /* Active inline editor for HR/Admin to edit the rejected logout time */
                          <div className="flex items-center justify-center gap-1 animate-fade-in">
                            <input
                              type="time"
                              value={editLogoutDraft}
                              onChange={(e) => setEditLogoutDraft(e.target.value)}
                              className="bg-card border border-primary text-foreground rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none shadow-sm"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSaveCorrectedTime(r, "logout", editLogoutDraft)}
                              disabled={judgingInProgress}
                              className="p-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                              title="Save & verify corrected logout time"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => setEditingLogoutId(null)}
                              className="p-1 rounded hover:bg-muted text-muted-foreground"
                              title="Cancel"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          /* Rejected logout time view for HR/Admin: displays rejected time with Edit and Reset buttons */
                          <div className="flex items-center justify-center gap-1.5">
                            <span
                              className="text-destructive font-medium text-[11px] line-through cursor-help"
                              title={r.logoutRejectionReason || "Logout judged false / rejected by HR"}
                            >
                              {r.submittedLogoutTime || "Rejected"}
                            </span>
                            <button
                              onClick={() => {
                                setEditingLogoutId(r.id);
                                setEditLogoutDraft(r.submittedLogoutTime || "18:00");
                              }}
                              className="p-1 rounded bg-muted/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                              title="Edit rejected clock time"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleResetTime(r, "logout")}
                              disabled={judgingInProgress}
                              className="p-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 transition-colors"
                              title="Reset rejected clock time (allows employee to re-submit)"
                            >
                              <RotateCcw className="h-3 w-3" />
                            </button>
                          </div>
                        )
                      ) : (
                        <input
                          type="time"
                          value={r.logoutTime || ""}
                          onChange={(e) => handleTimeChange(r, "logout", e.target.value)}
                          className="bg-transparent border border-border hover:border-primary/50 focus:border-primary rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none"
                        />
                      )
                    ) : isMyRow ? (
                      /* Employee View for their OWN row: Direct Logout Time Entry (Highlighted when rejected) */
                      isLogoutRejected ? (
                        <div
                          className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-destructive/15 text-destructive border border-destructive/40 shadow-sm font-semibold animate-fade-in"
                          title={
                            r.logoutRejectionReason
                              ? `Logout Rejected by HR: ${r.logoutRejectionReason}`
                              : "Your evening logout time was rejected by HR. Please contact HR to reset or correct."
                          }
                        >
                          <AlertTriangle className="h-3 w-3 shrink-0 text-destructive" />
                          <span className="line-through opacity-85 font-mono">{r.submittedLogoutTime || "--:--"}</span>
                          <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-destructive text-white px-1.5 py-0.5 rounded shadow-xs">
                            Rejected
                          </span>
                        </div>
                      ) : isLogoutApproved ? (
                        <span className="font-semibold text-foreground">
                          {r.logoutTime || r.submittedLogoutTime || "--:--"}
                        </span>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="time"
                            min={r.submittedLoginTime || r.loginTime || undefined}
                            value={r.submittedLogoutTime || r.logoutTime || ""}
                            onChange={(e) => handleEmployeeOwnTimeChange(r, "logout", e.target.value)}
                            className="bg-primary/5 border border-primary/40 hover:border-primary focus:border-primary rounded px-1.5 py-0.5 text-xs font-mono text-center focus:outline-none text-foreground"
                            title="Enter your evening logout time"
                          />
                        </div>
                      )
                    ) : (
                      /* Employee View for peer rows: Clean read-only */
                      <span>{r.logoutTime || r.submittedLogoutTime || "-"}</span>
                    )}
                  </td>

                  {/* 8. Hours Worked */}
                  <td className="py-2.5 px-3.5 text-center whitespace-nowrap border-r border-border/40 font-mono font-bold">
                    {isLeave ? (
                      <span className="text-amber-500 font-medium">0.00 hrs</span>
                    ) : isMyRow && (isLoginRejected || isLogoutRejected) ? (
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-destructive/15 text-destructive border border-destructive/30 font-bold"
                        title={
                          isLoginRejected && isLogoutRejected
                            ? "Login & Logout times rejected by HR"
                            : isLoginRejected
                            ? "Login time rejected by HR"
                            : "Logout time rejected by HR"
                        }
                      >
                        <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
                        <span>
                          {isLoginRejected && isLogoutRejected
                            ? "Punches Rejected"
                            : isLoginRejected
                            ? "Login Rejected"
                            : "Logout Rejected"}
                        </span>
                      </span>
                    ) : r.hoursWorked !== null ? (
                      <span
                        className={
                          r.hoursWorked >= 8
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-500"
                        }
                      >
                        {r.hoursWorked.toFixed(2)} hrs
                      </span>
                    ) : canEdit && (isLoginPending || isLogoutPending) ? (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        {isLoginPending && isLogoutPending
                          ? "Pending Both"
                          : isLoginPending
                          ? "Pending Login"
                          : "Pending Logout"}
                      </span>
                    ) : (
                      <span className="text-muted-foreground font-normal italic text-[11px]">
                        Incomplete
                      </span>
                    )}
                  </td>

                  {/* 9. HR Verification Status (HR / Admin ONLY) */}
                  {canEdit && (
                    <td className="py-2.5 px-3.5 text-center whitespace-nowrap border-r border-border/40">
                      {isLoginPending && isLogoutPending ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          <Clock className="h-3 w-3" />
                          <span>Login & Logout Pending</span>
                        </span>
                      ) : isLoginPending ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          <LogIn className="h-3 w-3" />
                          <span>Login Pending</span>
                        </span>
                      ) : isLogoutPending ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                          <LogOut className="h-3 w-3" />
                          <span>Logout Pending</span>
                        </span>
                      ) : isLoginApproved && isLogoutApproved ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                          <span>Fully Verified</span>
                        </span>
                      ) : isLoginApproved && !r.logoutTime ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                          <span>Login Verified</span>
                        </span>
                      ) : isLoginRejected || isLogoutRejected ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-destructive/10 text-destructive border border-destructive/20">
                          <XCircle className="h-3 w-3 text-destructive" />
                          <span>{isLoginRejected ? "Login Judged False" : "Logout Judged False"}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground font-mono">
                          Direct Entry
                        </span>
                      )}
                    </td>
                  )}

                  {/* 10. Daily Update Sent */}
                  <td className="py-2.5 px-3.5 text-center whitespace-nowrap border-r border-border/40">
                    {canEdit ? (
                      <input
                        type="checkbox"
                        checked={r.dailyUpdateSent}
                        onChange={() => handleDailyUpdateToggle(r)}
                        className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                        title={isMyRow ? "Toggle your daily update status" : ""}
                      />
                    ) : (
                      <span
                        className={`inline-block text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded ${
                          r.dailyUpdateSent
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {r.dailyUpdateSent ? "Yes" : "No"}
                      </span>
                    )}
                  </td>

                  {/* 11. Notes */}
                  <td className="py-2.5 px-3.5 border-r border-border/40 text-muted-foreground">
                    {(canEdit || isMyRow) && activeNotesId === r.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={notesDraft}
                          onChange={(e) => setNotesDraft(e.target.value)}
                          className="w-full px-2 py-0.5 text-xs rounded border border-primary bg-background text-foreground focus:outline-none"
                          autoFocus
                        />
                        <button
                          onClick={() => saveNotes(r)}
                          className="p-1 rounded bg-primary text-white hover:bg-primary-hover"
                          title="Save note"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setActiveNotesId(null)}
                          className="p-1 rounded hover:bg-muted text-muted-foreground"
                          title="Cancel"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => {
                          if (canEdit || isMyRow) {
                            setActiveNotesId(r.id);
                            setNotesDraft(r.notes || "");
                          }
                        }}
                        className={`truncate max-w-[260px] ${
                          canEdit || isMyRow
                            ? "cursor-pointer hover:text-foreground hover:underline"
                            : ""
                        }`}
                        title={
                          r.rejectionReason
                            ? `Reason: ${r.rejectionReason} | Note: ${r.notes}`
                            : r.notes || (canEdit || isMyRow ? "Click to add note" : "")
                        }
                      >
                        {r.notes || (
                          canEdit || isMyRow ? (
                            <span className="text-muted-foreground/40 italic">Add notes...</span>
                          ) : (
                            "-"
                          )
                        )}
                      </div>
                    )}
                  </td>

                  {/* Actions (Delete entry - HR Only) */}
                  {canEdit && (
                    <td className="py-2.5 px-2 text-center whitespace-nowrap">
                      {onDeleteRecord && (
                        <button
                          onClick={() => {
                            if (
                              confirm(
                                `Delete attendance record for ${r.employeeName} on ${r.attendanceDate}?`
                              )
                            ) {
                              onDeleteRecord(r.id);
                            }
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Delete entry (HR only)"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* HR Judge False (Reject) Modal */}
      {rejectingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-border pb-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Reject {rejectingRecord.target === "login" ? "Login" : "Logout"} Time
                </h3>
                <p className="text-xs text-muted-foreground">
                  {rejectingRecord.record.employeeName} ({rejectingRecord.record.empCode})
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border/60 text-xs space-y-1">
              <p className="font-semibold text-foreground">Submitted Entry Details:</p>
              <p className="text-muted-foreground font-mono">
                Date: {rejectingRecord.record.attendanceDate} • Mode: {rejectingRecord.record.mode}
              </p>
              <p className="text-muted-foreground font-mono">
                {rejectingRecord.target === "login"
                  ? `Submitted Login: ${rejectingRecord.record.submittedLoginTime || "-"}`
                  : `Submitted Logout: ${rejectingRecord.record.submittedLogoutTime || "-"}`}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Rejection Reason (notification will be dispatched to employee):
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Discrepancy with access log, unapproved early exit, inaccurate morning punch..."
                rows={3}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-destructive/40"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setRejectingRecord(null);
                  setRejectionReason("");
                }}
                disabled={judgingInProgress}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={judgingInProgress}
                className="px-4 py-2 rounded-xl bg-destructive text-white text-xs font-bold hover:bg-destructive/90 shadow-md transition-colors"
              >
                {judgingInProgress ? "Processing..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
