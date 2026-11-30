"use client";

import * as React from "react";
import { X, Clock, AlertCircle, CheckCircle2, LogIn, LogOut, Calendar, Lock } from "lucide-react";
import { AttendanceMode, SubmitTimeInput, AttendanceRecord } from "@/features/attendance/attendance.types";
import { AttendanceService } from "@/features/attendance/attendance.service";

interface SubmitTimeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  employee: { id: string; employeeId: string; fullName: string; department: string };
  onTimeSubmitted: (record: AttendanceRecord) => void;
  initialDate?: string;
  defaultSubmitType?: "login" | "logout" | "both";
  existingRecord?: AttendanceRecord | null;
  userRole?: string;
}

export function SubmitTimeDialog({
  isOpen,
  onClose,
  employee,
  onTimeSubmitted,
  initialDate,
  defaultSubmitType = "login",
  existingRecord,
  userRole = "EMPLOYEE",
}: SubmitTimeDialogProps) {
  const [attendanceDate, setAttendanceDate] = React.useState(
    initialDate || new Date().toISOString().split("T")[0]
  );
  const [submitType, setSubmitType] = React.useState<"login" | "logout" | "both">(defaultSubmitType);
  const [mode, setMode] = React.useState<AttendanceMode>("Office");
  const [loginTime, setLoginTime] = React.useState("09:00");
  const [logoutTime, setLogoutTime] = React.useState("18:00");
  const [dailyUpdateSent, setDailyUpdateSent] = React.useState(true);
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  const isLoginReviewed =
    userRole !== "ADMIN / HR" &&
    (existingRecord?.loginApprovalStatus === "APPROVED" ||
      existingRecord?.loginApprovalStatus === "REJECTED");
  const isLogoutReviewed =
    userRole !== "ADMIN / HR" &&
    (existingRecord?.logoutApprovalStatus === "APPROVED" ||
      existingRecord?.logoutApprovalStatus === "REJECTED");
  const isFullyReviewed = isLoginReviewed && isLogoutReviewed;

  // Sync state when dialog opens or existingRecord changes
  React.useEffect(() => {
    if (initialDate) {
      setAttendanceDate(initialDate);
    }
    if (existingRecord) {
      if (existingRecord.mode) setMode(existingRecord.mode);
      if (existingRecord.submittedLoginTime) setLoginTime(existingRecord.submittedLoginTime);
      else if (existingRecord.loginTime) setLoginTime(existingRecord.loginTime);

      if (existingRecord.submittedLogoutTime) setLogoutTime(existingRecord.submittedLogoutTime);
      else if (existingRecord.logoutTime) setLogoutTime(existingRecord.logoutTime);

      // If login is already reviewed/locked, auto-select logout
      if (isLoginReviewed && !isLogoutReviewed) {
        setSubmitType("logout");
      } else if (isLogoutReviewed && !isLoginReviewed) {
        setSubmitType("login");
      } else if (
        (existingRecord.submittedLoginTime || existingRecord.loginTime) &&
        !existingRecord.submittedLogoutTime &&
        !existingRecord.logoutTime
      ) {
        setSubmitType("logout");
      }
    }
  }, [initialDate, existingRecord, isOpen, isLoginReviewed, isLogoutReviewed]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (isFullyReviewed) {
      setError("Clock-in and clock-out times have already been reviewed by HR and cannot be modified.");
      return;
    }

    if (submitType === "login" && isLoginReviewed) {
      setError("Clock-in (login) time has already been reviewed by HR and cannot be changed.");
      return;
    }

    if (submitType === "logout" && isLogoutReviewed) {
      setError("Clock-out (logout) time has already been reviewed by HR and cannot be changed.");
      return;
    }

    if (submitType === "login" && !loginTime) {
      setError("Please specify your login time.");
      return;
    }
    if (submitType === "logout" && !logoutTime) {
      setError("Please specify your logout time.");
      return;
    }

    // Validation: Clock out time cannot be before clock in time
    const currentLogin = loginTime || existingRecord?.loginTime || existingRecord?.submittedLoginTime;
    if (logoutTime && currentLogin) {
      const [inH, inM] = currentLogin.split(":").map(Number);
      const [outH, outM] = logoutTime.split(":").map(Number);
      if (outH * 60 + outM < inH * 60 + inM) {
        setError("Clock out time cannot be before clock in time.");
        return;
      }
    }
    if (submitType === "both") {
      if (isLoginReviewed || isLogoutReviewed) {
        setError("Cannot submit full shift when part of it is already reviewed by HR.");
        return;
      }
      if (!loginTime || !logoutTime) {
        setError("Please specify both login and logout times.");
        return;
      }
      const [inH, inM] = loginTime.split(":").map(Number);
      const [outH, outM] = logoutTime.split(":").map(Number);
      if (outH * 60 + outM < inH * 60 + inM) {
        setError("Clock out time cannot be before clock in time.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const record = await AttendanceService.submitEmployeeTime(
        employee.id,
        {
          code: employee.employeeId,
          name: employee.fullName,
          dept: employee.department,
        },
        {
          attendanceDate,
          mode,
          submitType,
          loginTime: submitType === "logout" ? null : loginTime,
          logoutTime: submitType === "login" ? null : logoutTime,
          dailyUpdateSent,
          notes,
        },
        userRole
      );

      onTimeSubmitted(record);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to submit attendance time.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-5 my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Clock In / Out Submission</h3>
            <p className="text-xs text-muted-foreground">
              {employee.fullName} ({employee.employeeId}) • {employee.department}
            </p>
          </div>
        </div>

        {/* Informative Guidance */}
        <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/80 text-xs text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground">Separate Time Verification Workflow:</p>
          <p>
            You can clock in (submit Login Time) in the morning and clock out (submit Logout Time) in
            the evening separately. HR will verify each time entry independently before it is
            committed to the official register.
          </p>
        </div>

        {isFullyReviewed && (
          <div className="p-3 rounded-xl bg-muted/60 border border-border text-muted-foreground text-xs flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span>Clock-in and clock-out entries for this date have both been reviewed by HR and cannot be modified.</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Submission Type Selector */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Action Type</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => !isLoginReviewed && setSubmitType("login")}
                disabled={isLoginReviewed}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                  isLoginReviewed
                    ? "opacity-50 cursor-not-allowed bg-muted/50 border-border text-muted-foreground"
                    : submitType === "login"
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold"
                    : "border-border bg-background hover:bg-muted text-muted-foreground"
                }`}
                title={isLoginReviewed ? "Clock-in reviewed by HR (Locked)" : "Submit Clock-in Time"}
              >
                {isLoginReviewed ? <Lock className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
                <span className="text-[11px]">
                  {isLoginReviewed ? "Clock In (Locked)" : "Clock In (Login)"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => !isLogoutReviewed && setSubmitType("logout")}
                disabled={isLogoutReviewed}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                  isLogoutReviewed
                    ? "opacity-50 cursor-not-allowed bg-muted/50 border-border text-muted-foreground"
                    : submitType === "logout"
                    ? "border-blue-500 bg-blue-500/10 text-blue-500 font-bold"
                    : "border-border bg-background hover:bg-muted text-muted-foreground"
                }`}
                title={isLogoutReviewed ? "Clock-out reviewed by HR (Locked)" : "Submit Clock-out Time"}
              >
                {isLogoutReviewed ? <Lock className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                <span className="text-[11px]">
                  {isLogoutReviewed ? "Clock Out (Locked)" : "Clock Out (Logout)"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => !isLoginReviewed && !isLogoutReviewed && setSubmitType("both")}
                disabled={isLoginReviewed || isLogoutReviewed}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all text-center ${
                  isLoginReviewed || isLogoutReviewed
                    ? "opacity-50 cursor-not-allowed bg-muted/50 border-border text-muted-foreground"
                    : submitType === "both"
                    ? "border-primary bg-primary/10 text-primary font-bold"
                    : "border-border bg-background hover:bg-muted text-muted-foreground"
                }`}
                title={
                  isLoginReviewed || isLogoutReviewed
                    ? "Full shift cannot be edited because part of it is already reviewed by HR"
                    : "Submit Full Shift"
                }
              >
                {isLoginReviewed || isLogoutReviewed ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
                <span className="text-[11px]">
                  {isLoginReviewed || isLogoutReviewed ? "Full Shift (Locked)" : "Full Shift (Both)"}
                </span>
              </button>
            </div>
          </div>

          {/* Date & Mode */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Date</label>
              <input
                type="date"
                required
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Work Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as AttendanceMode)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-medium focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="Office">Office (Bangalore Facility)</option>
                <option value="WFH">WFH (Remote Engineering)</option>
              </select>
            </div>
          </div>

          {/* Time Inputs conditional on submitType */}
          <div className="grid grid-cols-2 gap-4">
            {(submitType === "login" || submitType === "both") && (
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center justify-between">
                  <span>Login Time (Clock In)</span>
                  <span className="text-[10px] text-emerald-500 font-mono">Morning</span>
                </label>
                <input
                  type="time"
                  required
                  value={loginTime}
                  onChange={(e) => setLoginTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            )}

            {(submitType === "logout" || submitType === "both") && (
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground flex items-center justify-between">
                  <span>Logout Time (Clock Out)</span>
                  <span className="text-[10px] text-blue-500 font-mono">Evening</span>
                </label>
                <input
                  type="time"
                  required
                  min={loginTime || existingRecord?.loginTime || existingRecord?.submittedLoginTime || undefined}
                  value={logoutTime}
                  onChange={(e) => {
                    const activeLogin = loginTime || existingRecord?.loginTime || existingRecord?.submittedLoginTime;
                    if (activeLogin && e.target.value < activeLogin) {
                      setError("Clock out time cannot be before clock in time.");
                      return;
                    }
                    setError("");
                    setLogoutTime(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            )}
          </div>

          {/* Daily Update Sent Toggle */}
          <div className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-muted/20">
            <input
              type="checkbox"
              id="dailyUpdateSent"
              checked={dailyUpdateSent}
              onChange={(e) => setDailyUpdateSent(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
            />
            <label htmlFor="dailyUpdateSent" className="text-xs text-foreground cursor-pointer">
              Daily engineering standup update sent to lead
            </label>
          </div>

          {/* Notes / Activities */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Shift Tasks / Engineering Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. EOS M290 titanium parameters test, AS9100 quality documentation..."
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                isFullyReviewed ||
                (submitType === "login" && isLoginReviewed) ||
                (submitType === "logout" && isLogoutReviewed) ||
                (submitType === "both" && (isLoginReviewed || isLogoutReviewed))
              }
              className="px-5 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>
                {submitting
                  ? "Submitting..."
                  : isFullyReviewed
                  ? "Reviewed by HR (Locked)"
                  : submitType === "login"
                  ? "Submit Morning Clock In"
                  : submitType === "logout"
                  ? "Submit Evening Clock Out"
                  : "Submit Shift Hours"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
