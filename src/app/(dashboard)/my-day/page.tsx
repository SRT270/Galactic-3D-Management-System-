"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Clock,
  CheckSquare,
  CalendarOff,
  Building2,
  Home,
  AlertCircle,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  XCircle,
  LogIn,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { AttendanceService } from "@/features/attendance/attendance.service";
import { AttendanceRecord } from "@/features/attendance/attendance.types";
import { TaskService } from "@/features/tasks/task.service";
import { TaskItem } from "@/features/tasks/task.types";
import { SubmitTimeDialog } from "@/components/attendance/SubmitTimeDialog";

export default function MyDayPage() {
  const { user } = useAuth();
  const [todayRecord, setTodayRecord] = React.useState<AttendanceRecord | null>(null);
  const [myTasks, setMyTasks] = React.useState<TaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = React.useState(true);
  const [tasksError, setTasksError] = React.useState("");
  const [showSubmitModal, setShowSubmitModal] = React.useState(false);
  const todayStr = React.useMemo(() => new Date().toISOString().split("T")[0], []);
  const activeTasks = React.useMemo(
    () => myTasks.filter((task) => task.status !== "COMPLETED"),
    [myTasks]
  );
  const highPriorityTasks = React.useMemo(
    () => activeTasks.filter((task) => task.priority === "HIGH"),
    [activeTasks]
  );

  const loadTodayAttendance = React.useCallback(async () => {
    if (!user) return;
    setTasksLoading(true);
    setTasksError("");
    try {
      const [records, allTasks] = await Promise.all([
        AttendanceService.getAttendanceRecords({ date: todayStr }),
        TaskService.getTasks(),
      ]);
      const match = records.find(
        (r) => r.employeeId === user.id || r.empCode === user.employeeId
      );
      setTodayRecord(match || null);
      setMyTasks(
        allTasks.filter(
          (t) =>
            t.assigneeId === user.id ||
            t.assigneeId === user.employeeId ||
            t.assigneeName.toLowerCase() === user.fullName.toLowerCase()
        )
      );
    } catch (error) {
      setTasksError(
        error instanceof Error ? error.message : "Failed to load your assigned tasks."
      );
    } finally {
      setTasksLoading(false);
    }
  }, [user, todayStr]);

  React.useEffect(() => {
    loadTodayAttendance();
  }, [loadTodayAttendance]);

  const handleTimeSubmitted = (record: AttendanceRecord) => {
    setTodayRecord(record);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary uppercase tracking-widest border border-primary/20">
            Personal Engineering Workspace
          </span>
          <span className="text-xs font-mono text-muted-foreground">{user?.employeeId}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
          Good day, {user?.fullName}
        </h1>
        <p className="text-xs text-muted-foreground max-w-xl">
          Here is your daily shift overview, separate morning login and evening logout verification status, assigned tasks, and leave balance summary.
        </p>
      </div>

      {/* Grid: 3 Personal Metric Containers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Status Card with Separate Login & Logout States */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Today&apos;s Shift Punches
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                {todayRecord?.mode || "Office"}
              </span>
            </div>

            {/* Separate Morning Login & Evening Logout Status */}
            <div className="space-y-2.5">
              {/* Morning Login */}
              <div className="p-3 rounded-2xl border border-border bg-muted/20 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                    <LogIn className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Morning Clock In</span>
                    <p className="text-base font-bold font-mono text-foreground">
                      {todayRecord?.loginTime || todayRecord?.submittedLoginTime || "--:--"}
                    </p>
                  </div>
                </div>

                <div>
                  {todayRecord?.loginApprovalStatus === "APPROVED" ? (
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Verified by HR
                    </span>
                  ) : todayRecord?.loginApprovalStatus === "PENDING" ? (
                    <span className="text-[10px] font-mono font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      Pending HR Review
                    </span>
                  ) : todayRecord?.loginApprovalStatus === "REJECTED" ? (
                    <span className="text-[10px] font-mono font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded border border-destructive/20">
                      Rejected by HR
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Not Punched
                    </span>
                  )}
                </div>
              </div>

              {/* Evening Logout */}
              <div className="p-3 rounded-2xl border border-border bg-muted/20 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
                    <LogOut className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">Evening Clock Out</span>
                    <p className="text-base font-bold font-mono text-foreground">
                      {todayRecord?.logoutTime || todayRecord?.submittedLogoutTime || "--:--"}
                    </p>
                  </div>
                </div>

                <div>
                  {todayRecord?.logoutApprovalStatus === "APPROVED" ? (
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Verified by HR
                    </span>
                  ) : todayRecord?.logoutApprovalStatus === "PENDING" ? (
                    <span className="text-[10px] font-mono font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      Pending HR Review
                    </span>
                  ) : todayRecord?.logoutApprovalStatus === "REJECTED" ? (
                    <span className="text-[10px] font-mono font-bold text-destructive bg-destructive/10 px-2 py-0.5 rounded border border-destructive/20">
                      Rejected by HR
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-muted-foreground">
                      Not Punched
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
            <button
              onClick={() => setShowSubmitModal(true)}
              className="font-bold text-primary hover:underline flex items-center gap-1"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {!todayRecord?.submittedLoginTime && !todayRecord?.loginTime
                  ? "Clock In (Login)"
                  : !todayRecord?.submittedLogoutTime && !todayRecord?.logoutTime
                  ? "Clock Out (Logout)"
                  : "Update Submitted Times"}
              </span>
            </button>
            <Link href="/attendance" className="font-semibold text-muted-foreground hover:text-foreground">
              Register &rarr;
            </Link>
          </div>
        </div>

        {/* Assigned Tasks */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Assigned Deliverables
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/10 text-blue-500 border border-blue-500/20">
              {tasksLoading ? "Loading" : `${activeTasks.length} Active`}
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-bold font-mono text-foreground">
              {tasksLoading ? "—" : `${highPriorityTasks.length} High Priority`}
            </p>
            {tasksError ? (
              <p role="alert" className="text-xs text-destructive">{tasksError}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {tasksLoading
                  ? "Loading your assigned tasks..."
                  : highPriorityTasks[0]?.title ||
                    activeTasks[0]?.title ||
                    "No active tasks assigned."}
              </p>
            )}
          </div>
          <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {tasksLoading
                ? " "
                : `${myTasks.filter((task) => task.status === "COMPLETED").length} completed`}
            </span>
            <Link href="/tasks" className="font-semibold text-primary hover:underline">
              Open Board &rarr;
            </Link>
          </div>
        </div>

        {/* Leave Balances */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Available Leave
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
              Cycle 2026
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-3xl font-bold font-mono text-foreground">14 Days</p>
            <p className="text-xs text-muted-foreground">Casual: 6 • Sick: 8 • Annual: 13</p>
          </div>
          <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Manage or Rescind</span>
            <Link href="/leave" className="font-semibold text-primary hover:underline">
              My Leaves &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Today's Focus List */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">Assigned Engineering Focus Items</h3>
            <p className="text-xs text-muted-foreground">Active tickets under your responsibility</p>
          </div>
          <Link href="/tasks" className="text-xs font-semibold text-primary hover:underline">
            Manage All Tasks
          </Link>
        </div>

        <div className="space-y-3 text-xs">
          {tasksLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Loading your assigned tasks...
            </div>
          ) : tasksError ? (
            <div role="alert" className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-sm text-destructive">
              {tasksError}
            </div>
          ) : myTasks.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-border bg-muted/20 text-center space-y-1.5">
              <CheckSquare className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-semibold text-foreground">No active tasks assigned yet</p>
              <p className="text-[11px] text-muted-foreground">
                Tasks created for {user?.department || "your department"} will appear here.
              </p>
            </div>
          ) : (
            myTasks.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className="p-4 rounded-2xl border border-border bg-muted/20 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <CheckSquare className="h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">{task.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Due {task.dueDate} • {task.department}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                    task.status === "COMPLETED"
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                      : task.status === "IN_PROGRESS"
                      ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  {task.status.replace("_", " ")}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Submit Time Modal */}
      {user && (
        <SubmitTimeDialog
          isOpen={showSubmitModal}
          onClose={() => setShowSubmitModal(false)}
          employee={{
            id: user.id,
            employeeId: user.employeeId || "G3D-EMP-001",
            fullName: user.fullName || "Employee",
            department: user.department || "Tech Department",
          }}
          existingRecord={todayRecord}
          onTimeSubmitted={handleTimeSubmitted}
        />
      )}
    </div>
  );
}
