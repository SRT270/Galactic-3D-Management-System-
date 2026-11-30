"use client";

import * as React from "react";
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  Users,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
  Building2,
  RefreshCw,
} from "lucide-react";
import { AttendanceService } from "@/features/attendance/attendance.service";
import { AttendanceRecord } from "@/features/attendance/attendance.types";
import { TaskService } from "@/features/tasks/task.service";
import { TaskItem } from "@/features/tasks/task.types";
import { DEPARTMENTS } from "@/features/employees/employee.types";
import { exportAttendanceToCSV, exportAttendanceToExcel } from "@/lib/excel-export";
import { useAuth } from "@/features/auth/auth-context";

export default function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [records, setRecords] = React.useState<AttendanceRecord[]>([]);
  const [tasks, setTasks] = React.useState<TaskItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Date Range and Filter State
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const [startDate, setStartDate] = React.useState(thirtyDaysAgo.toISOString().split("T")[0]);
  const [endDate, setEndDate] = React.useState(today.toISOString().split("T")[0]);
  const [selectedDept, setSelectedDept] = React.useState("All");
  const [selectedMode, setSelectedMode] = React.useState("All");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [dateError, setDateError] = React.useState("");

  const loadAttendance = React.useCallback(async () => {
    setLoading(true);
    try {
      const [attData, taskData] = await Promise.all([
        AttendanceService.getAttendanceRecords(),
        TaskService.getTasks(),
      ]);
      setRecords(attData);
      setTasks(taskData);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // Handle Date changes with validation
  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (endDate && val > endDate) {
      setDateError("Start date cannot be after end date.");
    } else {
      setDateError("");
    }
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    if (startDate && val < startDate) {
      setDateError("End date cannot be earlier than start date.");
    } else {
      setDateError("");
    }
  };

  // Filtered rows for live preview
  const filteredRecords = React.useMemo(() => {
    return records.filter((r) => {
      // Date filter
      if (startDate && r.attendanceDate < startDate) return false;
      if (endDate && r.attendanceDate > endDate) return false;

      // Department filter
      if (selectedDept !== "All" && r.department !== selectedDept) return false;

      // Mode filter
      if (selectedMode !== "All" && r.mode !== selectedMode) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = r.employeeName.toLowerCase().includes(q);
        const matchesCode = r.empCode.toLowerCase().includes(q);
        const matchesDept = r.department.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesDept) return false;
      }

      return true;
    });
  }, [records, startDate, endDate, selectedDept, selectedMode, searchQuery]);

  // Summary Metrics for the Selected Date Range
  const metrics = React.useMemo(() => {
    const total = filteredRecords.length;
    const office = filteredRecords.filter((r) => r.mode === "Office").length;
    const wfh = filteredRecords.filter((r) => r.mode === "WFH").length;
    const leave = filteredRecords.filter((r) => r.mode === "Leave").length;
    const totalHours = filteredRecords.reduce((acc, curr) => acc + (curr.hoursWorked || 0), 0);
    const avgHours = total > 0 ? (totalHours / total).toFixed(1) : "0.0";

    return { total, office, wfh, leave, totalHours: totalHours.toFixed(1), avgHours };
  }, [filteredRecords]);

  // Map employee name -> tasks worked on (as assignee or member)
  const tasksByEmployee = React.useMemo(() => {
    const map: Record<string, string> = {};
    const grouped: Record<string, string[]> = {};
    for (const r of filteredRecords) {
      const nameLower = r.employeeName.toLowerCase();
      if (!grouped[r.employeeName]) {
        const matched = tasks.filter((t) => {
          const isAssignee =
            t.assigneeName?.toLowerCase() === nameLower ||
            (r.empCode && t.assigneeId === r.empCode);
          const isMember =
            t.members &&
            t.members
              .toLowerCase()
              .split(",")
              .some((m) => m.trim() === nameLower || m.trim().includes(nameLower));
          return isAssignee || isMember;
        });
        grouped[r.employeeName] = matched.map((t) => `${t.title} (${t.status.replace("_", " ")})`);
        map[r.employeeName] = grouped[r.employeeName].join("; ") || "-";
      }
    }
    return map;
  }, [filteredRecords, tasks]);

  // Export handlers
  const handleExportCSV = () => {
    if (dateError) {
      alert(dateError);
      return;
    }
    const filename = `Galactic_3D_Attendance_${startDate}_to_${endDate}.csv`;
    exportAttendanceToCSV(filteredRecords, filename, { tasksByEmployee });
  };

  const handleExportExcel = () => {
    if (dateError) {
      alert(dateError);
      return;
    }
    const filename = `Galactic_3D_Attendance_${startDate}_to_${endDate}.xlsx`;
    exportAttendanceToExcel(filteredRecords, filename, tasksByEmployee);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">Attendance &amp; Workforce Reports</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                CSV Export Engine
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select custom date ranges and department filters to generate and download official employee attendance, login, logout, and department CSV logs.
            </p>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            disabled={filteredRecords.length === 0 || !!dateError}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
            title="Download CSV for selected date range"
          >
            <Download className="h-4 w-4" />
            <span>Download CSV Report ({filteredRecords.length})</span>
          </button>
          <button
            onClick={handleExportExcel}
            disabled={filteredRecords.length === 0 || !!dateError}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-border bg-card text-xs font-semibold text-foreground hover:bg-muted shadow-sm transition-colors disabled:opacity-50"
            title="Download formatted Excel (.xlsx)"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
            <span>Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Date Range & Department Filter Control Card */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">Select Date Range &amp; Department Filters</h3>
          </div>
          <button
            onClick={() => {
              setStartDate(thirtyDaysAgo.toISOString().split("T")[0]);
              setEndDate(today.toISOString().split("T")[0]);
              setSelectedDept("All");
              setSelectedMode("All");
              setSearchQuery("");
              setDateError("");
            }}
            className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Reset Filters</span>
          </button>
        </div>

        {dateError && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{dateError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
          {/* Start Date */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3 text-muted-foreground" />
              <span>Start Date *</span>
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* End Date */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground flex items-center gap-1">
              <Calendar className="h-3 w-3 text-muted-foreground" />
              <span>End Date *</span>
            </label>
            <input
              type="date"
              required
              min={startDate}
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* Department Filter */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground flex items-center gap-1">
              <Building2 className="h-3 w-3 text-muted-foreground" />
              <span>Department</span>
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Attendance Mode */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground flex items-center gap-1">
              <Filter className="h-3 w-3 text-muted-foreground" />
              <span>Work Mode</span>
            </label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="All">All Modes</option>
              <option value="Office">Office Only</option>
              <option value="WFH">WFH Only</option>
              <option value="Leave">Leave Only</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground flex items-center gap-1">
              <Search className="h-3 w-3 text-muted-foreground" />
              <span>Search Employee</span>
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Name or ID..."
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        {/* Quick Summary Chips for Current Selection */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border/60 text-xs">
          <span className="text-[11px] text-muted-foreground font-semibold">Range Summary:</span>
          <span className="font-mono px-2 py-0.5 rounded-lg bg-muted text-foreground border border-border">
            Total Rows: <strong>{metrics.total}</strong>
          </span>
          <span className="font-mono px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            Office: <strong>{metrics.office}</strong>
          </span>
          <span className="font-mono px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20">
            WFH: <strong>{metrics.wfh}</strong>
          </span>
          <span className="font-mono px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
            Leave: <strong>{metrics.leave}</strong>
          </span>
          <span className="font-mono px-2 py-0.5 rounded-lg bg-purple-500/10 text-purple-500 border border-purple-500/20">
            Total Hours: <strong>{metrics.totalHours} hrs</strong>
          </span>
        </div>
      </div>

      {/* Report Data Preview Table */}
      <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">
              Report Data Preview ({filteredRecords.length} records matching {startDate} to {endDate})
            </h3>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">Loading report records...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground italic">
            No attendance entries match the chosen date range ({startDate} to {endDate}) and filters.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <th className="py-3 px-3.5 text-center">#</th>
                  <th className="py-3 px-3.5">Date</th>
                  <th className="py-3 px-3.5">Emp ID</th>
                  <th className="py-3 px-4">Employee Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-3 text-center">Mode</th>
                  <th className="py-3 px-3.5 text-center">Login Time</th>
                  <th className="py-3 px-3.5 text-center">Logout Time</th>
                  <th className="py-3 px-3.5 text-center">Hours</th>
                  <th className="py-3 px-4">Tasks Worked On</th>
                  <th className="py-3 px-4">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRecords.map((r, i) => (
                  <tr key={r.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-2.5 px-3.5 text-center font-mono text-muted-foreground text-[11px]">
                      {i + 1}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono font-medium text-foreground whitespace-nowrap">
                      {r.attendanceDate}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono font-bold text-primary whitespace-nowrap">
                      {r.empCode}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-foreground whitespace-nowrap">
                      {r.employeeName}
                    </td>
                    <td className="py-2.5 px-4 text-muted-foreground whitespace-nowrap">
                      {r.department}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                          r.mode === "Office"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            : r.mode === "WFH"
                            ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                            : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                        }`}
                      >
                        {r.mode}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-center font-mono text-foreground whitespace-nowrap">
                      {r.loginTime || (r.timeApprovalStatus === "PENDING" ? `Sub: ${r.submittedLoginTime}` : "-")}
                    </td>
                    <td className="py-2.5 px-3.5 text-center font-mono text-foreground whitespace-nowrap">
                      {r.logoutTime || (r.timeApprovalStatus === "PENDING" ? `Sub: ${r.submittedLogoutTime}` : "-")}
                    </td>
                    <td className="py-2.5 px-3.5 text-center font-mono font-bold text-foreground whitespace-nowrap">
                      {r.hoursWorked !== null ? `${r.hoursWorked} hrs` : "0.00 hrs"}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-muted-foreground max-w-[260px] truncate" title={tasksByEmployee[r.employeeName] || "-"}>
                      {tasksByEmployee[r.employeeName] || "-"}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                          r.timeApprovalStatus === "APPROVED"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : r.timeApprovalStatus === "REJECTED"
                            ? "bg-destructive/10 text-destructive"
                            : r.timeApprovalStatus === "PENDING"
                            ? "bg-amber-500/10 text-amber-500"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {r.timeApprovalStatus || "DIRECT"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
