"use client";

import * as React from "react";
import { X, Calendar, Plus, AlertCircle } from "lucide-react";
import { AttendanceMode, CreateAttendanceInput, AttendanceRecord } from "@/features/attendance/attendance.types";
import { AttendanceService } from "@/features/attendance/attendance.service";
import { Employee } from "@/features/employees/employee.types";

interface CreateAttendanceDialogProps {
  isOpen: boolean;
  employees: Employee[];
  onClose: () => void;
  onRecordCreated: (record: AttendanceRecord) => void;
  userRole: string;
}

export function CreateAttendanceDialog({
  isOpen,
  employees,
  onClose,
  onRecordCreated,
  userRole,
}: CreateAttendanceDialogProps) {
  const [employeeId, setEmployeeId] = React.useState("");
  const [attendanceDate, setAttendanceDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [mode, setMode] = React.useState<AttendanceMode>("Office");
  const [loginTime, setLoginTime] = React.useState("09:00");
  const [logoutTime, setLogoutTime] = React.useState("18:00");
  const [dailyUpdateSent, setDailyUpdateSent] = React.useState(true);
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (employees.length > 0 && !employeeId) {
      setEmployeeId(employees[0].id);
    }
  }, [employees, employeeId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const targetEmp = employees.find((e) => e.id === employeeId);
    if (!targetEmp) {
      setError("Please select an employee.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await AttendanceService.createAttendance(
        {
          employeeId,
          attendanceDate,
          mode,
          loginTime: mode === "Leave" ? null : loginTime,
          logoutTime: mode === "Leave" ? null : logoutTime,
          dailyUpdateSent: mode !== "Leave" && dailyUpdateSent,
          notes,
        },
        userRole,
        {
          code: targetEmp.employeeId,
          name: targetEmp.fullName,
          dept: targetEmp.department,
        }
      );

      onRecordCreated(created);
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to log attendance record.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl relative space-y-5 my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Plus className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Log Attendance Record</h2>
            <p className="text-xs text-muted-foreground">
              Add individual attendance entry for Galactic 3D staff.
            </p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Employee *</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.employeeId} - {emp.fullName} ({emp.department})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Date *</label>
              <input
                type="date"
                required
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Attendance Mode *</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as AttendanceMode)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="Office">Office</option>
                <option value="WFH">WFH (Remote)</option>
                <option value="Leave">Leave</option>
              </select>
            </div>
          </div>

          {mode !== "Leave" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Login Time</label>
                <input
                  type="time"
                  value={loginTime}
                  onChange={(e) => setLoginTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Logout Time</label>
                <input
                  type="time"
                  value={logoutTime}
                  onChange={(e) => setLogoutTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
          )}

          {mode !== "Leave" && (
            <label className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={dailyUpdateSent}
                onChange={(e) => setDailyUpdateSent(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>Daily Update / Engineering Report Sent</span>
            </label>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-foreground">Notes / Operational Tasks</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. EOS M290 titanium chamber calibration"
              className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Log Entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
