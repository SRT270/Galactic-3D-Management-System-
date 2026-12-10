"use client";

import * as React from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  Home,
  CalendarOff,
  Clock,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  CheckSquare,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Legend, CartesianGrid } from "recharts";
import { useAuth } from "@/features/auth/auth-context";
import { EmployeeService } from "@/features/employees/employee.service";
import { AttendanceService } from "@/features/attendance/attendance.service";
import { LeaveService } from "@/features/leave/leave.service";
import { DashboardAttendanceSummary } from "@/features/attendance/attendance.service";
import { Employee } from "@/features/employees/employee.types";
import { AttendanceRecord } from "@/features/attendance/attendance.types";

export default function DashboardPage() {
  const { user } = useAuth();

  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [attendance, setAttendance] = React.useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dashboardError, setDashboardError] = React.useState("");
  const [summary, setSummary] = React.useState<DashboardAttendanceSummary>({
    officeCount: 0,
    wfhCount: 0,
    leaveCount: 0,
    departmentBreakdown: [],
  });
  const today = React.useMemo(() => new Date().toISOString().split("T")[0], []);

  React.useEffect(() => {
    async function loadDashboardData() {
      setLoading(true);
      setDashboardError("");
      try {
        const [empData, attData, summaryData] = await Promise.all([
          EmployeeService.getEmployees({ status: "active" }),
          AttendanceService.getAttendanceRecords(),
          AttendanceService.getDashboardAttendanceSummary(today),
        ]);
        setEmployees(empData);
        setAttendance(attData);
        setSummary(summaryData);
      } catch (error) {
        setDashboardError(
          error instanceof Error ? error.message : "Failed to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadDashboardData();
  }, [today, user?.id]);

  const departmentChartData = React.useMemo(() => {
    return summary.departmentBreakdown.map((department) => ({
      name: department.department.split(" ")[0],
      fullName: department.department,
      present: department.officeCount,
      wfh: department.wfhCount,
      leave: department.leaveCount,
    }));
  }, [summary]);

  return (
    <div className="space-y-6">
      {dashboardError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          {dashboardError}
        </div>
      )}

      {/* Top Banner with Quick Actions */}
      <div className="rounded-3xl border border-border bg-gradient-to-r from-card to-muted/30 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary uppercase tracking-widest border border-primary/20">
              Galactic 3D Additive Operations
            </span>
            <span className="text-xs text-muted-foreground font-mono">
              Welcome back, <strong className="text-foreground">{user?.fullName}</strong>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Workforce & Operations Management
          </h1>
          <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
            Centralized enterprise platform for attendance governance, departmental task workflows, R&amp;D engineering operations, and employee lifecycle management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/attendance"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Attendance Register</span>
          </Link>
          <Link
            href="/employees"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted shadow-sm transition-colors"
          >
            <Users className="h-4 w-4" />
            <span>Employees ({employees.length})</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Calculated from Live Records */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Active Employees */}
        <div className="p-5 rounded-3xl border border-border bg-card hover:border-border/80 shadow-sm space-y-3 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Workforce</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-foreground">
              {employees.length}
            </span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">100% Active</span>
          </div>
        </div>

        {/* Office Present Today */}
        <div className="p-5 rounded-3xl border border-border bg-card hover:border-border/80 shadow-sm space-y-3 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Present in Office</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {loading ? "—" : summary.officeCount}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground">Bangalore Labs</span>
          </div>
        </div>

        {/* Remote / WFH */}
        <div className="p-5 rounded-3xl border border-border bg-card hover:border-border/80 shadow-sm space-y-3 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Remote (WFH)</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
              <Home className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-indigo-500">
              {loading ? "—" : summary.wfhCount}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground">Simulation / DfAM</span>
          </div>
        </div>

        {/* On Leave */}
        <div className="p-5 rounded-3xl border border-border bg-card hover:border-border/80 shadow-sm space-y-3 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">On Leave</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <CalendarOff className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-bold font-mono text-amber-500">
              {loading ? "—" : summary.leaveCount}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground">Approved Time Off</span>
          </div>
        </div>
      </div>

      {/* Grid: Live Attendance Summary & Operational Highlights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Workforce Attendance Bar Chart */}
        <div className="lg:col-span-2 rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Workforce Attendance by Department</h3>
              <p className="text-xs text-muted-foreground">Directly aggregated from Excel attendance logs</p>
            </div>
            <Link
              href="/attendance"
              className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
            >
              <span>Open Register</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentChartData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={false} />
                <Legend />
                <Bar dataKey="present" fill="#10B981" radius={[4, 4, 0, 0]} name="Office" />
                <Bar dataKey="wfh" fill="#3B82F6" radius={[4, 4, 0, 0]} name="WFH" />
                <Bar dataKey="leave" fill="#F59E0B" radius={[4, 4, 0, 0]} name="Leave" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Operational Feed */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="border-b border-border pb-4">
            <h3 className="text-sm font-bold text-foreground">Live Attendance &amp; Operations Feed</h3>
            <p className="text-xs text-muted-foreground">Real-time updates across all departments</p>
          </div>
          {attendance.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-border bg-muted/20 text-center space-y-1.5">
              <Clock className="h-5 w-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-semibold text-foreground">No attendance activity logged yet</p>
              <p className="text-[11px] text-muted-foreground">
                Real-time employee punches and HR verifications will appear here as your team checks in.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {attendance.slice(0, 4).map((rec) => (
                <div key={rec.id} className="flex items-start gap-3 p-3.5 rounded-2xl bg-muted/30 border border-border">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      rec.timeApprovalStatus === "APPROVED"
                        ? "text-emerald-500"
                        : rec.timeApprovalStatus === "REJECTED"
                        ? "text-destructive"
                        : "text-amber-500"
                    }`}
                  />
                  <div>
                    <p className="font-semibold text-foreground">
                      {rec.employeeName} ({rec.empCode}) • {rec.mode}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {rec.department} • {rec.attendanceDate} • Status: {rec.timeApprovalStatus}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
