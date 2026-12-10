"use client";

import * as React from "react";
import {
  CalendarOff,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  AlertCircle,
  Edit2,
  Undo2,
  AlertTriangle,
  Info,
  Trash2,
  UserCheck,
  History,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { LeaveRequest, LeaveType, LeaveStatus } from "@/features/leave/leave.types";
import { LeaveService } from "@/features/leave/leave.service";

export default function LeavePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [requests, setRequests] = React.useState<LeaveRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [showApplyModal, setShowApplyModal] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"my-leaves" | "all-leaves">(
    isAdmin ? "all-leaves" : "my-leaves"
  );
  const [statusFilter, setStatusFilter] = React.useState<string>("All");

  // Edit Leave Request state
  const [editingRequest, setEditingRequest] = React.useState<LeaveRequest | null>(null);
  const [editLeaveType, setEditLeaveType] = React.useState<LeaveType>("Casual");
  const [editStartDate, setEditStartDate] = React.useState("");
  const [editEndDate, setEditEndDate] = React.useState("");
  const [editReason, setEditReason] = React.useState("");
  const [editError, setEditError] = React.useState("");
  const [editSubmitting, setEditSubmitting] = React.useState(false);

  // Rescind / Delete Leave Request state
  const [rescindingRequest, setRescindingRequest] = React.useState<LeaveRequest | null>(null);
  const [rescindSubmitting, setRescindSubmitting] = React.useState(false);

  // Apply form state
  const [leaveType, setLeaveType] = React.useState<LeaveType>("Casual");
  const [startDate, setStartDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = React.useState("");
  const [formError, setFormError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const loadRequests = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await LeaveService.getLeaveRequests();
      setRequests(data);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Failed to load leave requests."
      );
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadRequests();
  }, [user]);

  React.useEffect(() => {
    if (isAdmin) {
      setActiveTab("all-leaves");
    }
  }, [isAdmin]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (new Date(endDate) < new Date(startDate)) {
      setFormError("Leave End date cannot be before start date.");
      return;
    }

    if (!reason.trim()) {
      setFormError("Please state a brief reason for your leave request.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await LeaveService.applyForLeave({
        employeeId: user?.id || "emp-temp",
        empCode: user?.employeeId || "G3D-EMP-001",
        employeeName: user?.fullName || "Employee",
        department: user?.department || "Tech Department",
        leaveType,
        startDate,
        endDate,
        reason,
      });

      setRequests((prev) => [created, ...prev]);
      setShowApplyModal(false);
      setReason("");
      setActiveTab("my-leaves");
    } catch (err: any) {
      setFormError(err?.message || "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (req: LeaveRequest) => {
    setEditingRequest(req);
    setEditLeaveType(req.leaveType);
    setEditStartDate(req.startDate);
    setEditEndDate(req.endDate);
    setEditReason(req.reason);
    setEditError("");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest || !user) return;
    setEditError("");

    if (new Date(editEndDate) < new Date(editStartDate)) {
      setEditError("Leave End date cannot be before start date.");
      return;
    }

    if (!editReason.trim()) {
      setEditError("Please enter a reason for your leave.");
      return;
    }

    setEditSubmitting(true);
    try {
      const updated = await LeaveService.updateLeaveRequest(
        editingRequest.id,
        user.id,
        {
          leaveType: editLeaveType,
          startDate: editStartDate,
          endDate: editEndDate,
          reason: editReason,
        },
        user.role
      );

      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditingRequest(null);
    } catch (err: any) {
      setEditError(err?.message || "Failed to update leave request.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleConfirmRescind = async () => {
    if (!rescindingRequest || !user) return;
    setRescindSubmitting(true);
    try {
      const updated = await LeaveService.rescindLeaveRequest(
        rescindingRequest.id,
        user.id,
        user.role
      );
      setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setRescindingRequest(null);
    } catch (err: any) {
      alert(err?.message || "Failed to rescind leave request.");
    } finally {
      setRescindSubmitting(false);
    }
  };

  const handleDeleteFromEdit = async (req: LeaveRequest) => {
    if (!user) return;
    if (
      !confirm(
        `Are you sure you want to delete and rescind this leave application (${req.startDate} to ${req.endDate})?`
      )
    ) {
      return;
    }

    try {
      setEditSubmitting(true);
      const rescinded = await LeaveService.deleteLeaveRequest(req.id, user.id, user.role);
      setRequests((prev) => prev.map((r) => (r.id === rescinded.id ? rescinded : r)));
      setEditingRequest(null);
    } catch (err: any) {
      alert(err?.message || "Failed to delete leave request.");
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleReview = async (id: string, status: "APPROVED" | "REJECTED") => {
    if (!isAdmin) return;
    const note = prompt(
      `Optional HR note / feedback for ${status === "APPROVED" ? "approval" : "rejection"}:`
    );
    const updated = await LeaveService.reviewLeaveRequest(
      id,
      status,
      user?.fullName || "HR Admin",
      note || undefined,
      user?.id
    );
    setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleRemoveRecord = async (id: string) => {
    if (!isAdmin) return;
    await LeaveService.removeLeaveRecord(id, user?.role);
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  // Helper to determine if current user owns the leave request
  const isOwner = React.useCallback(
    (req: LeaveRequest) => {
      if (!user) return false;
      return (
        req.employeeId === user.id ||
        req.empCode === user.employeeId ||
        req.employeeName === user.fullName
      );
    },
    [user]
  );

  // My Applied Leaves (for the current logged-in employee)
  const myLeaves = React.useMemo(() => {
    return requests.filter(isOwner);
  }, [requests, isOwner]);

  // Live leave balances derived from approved leaves
  const leaveBalances = React.useMemo(() => {
    const sumApprovedDays = (type: LeaveType) =>
      myLeaves
        .filter((r) => r.leaveType === type && r.status === "APPROVED")
        .reduce((sum, r) => sum + (Number(r.daysCount) || 0), 0);

    const casualTotal = 12;
    const sickTotal = 12;
    const annualTotal = 15;

    const casualUsed = sumApprovedDays("Casual");
    const sickUsed = sumApprovedDays("Sick");
    const annualUsed = sumApprovedDays("Annual");

    return {
      casual: {
        total: casualTotal,
        used: casualUsed,
        available: Math.max(0, casualTotal - casualUsed),
        pct: Math.min(100, Math.round((casualUsed / casualTotal) * 100)),
      },
      sick: {
        total: sickTotal,
        used: sickUsed,
        available: Math.max(0, sickTotal - sickUsed),
        pct: Math.min(100, Math.round((sickUsed / sickTotal) * 100)),
      },
      annual: {
        total: annualTotal,
        used: annualUsed,
        available: Math.max(0, annualTotal - annualUsed),
        pct: Math.min(100, Math.round((annualUsed / annualTotal) * 100)),
      },
    };
  }, [myLeaves]);

  // Filter requests based on tab and status
  // Rescinded leaves must only appear to the employee themselves, and all employees to HR/admin
  const currentList = React.useMemo(() => {
    const base = activeTab === "my-leaves" ? myLeaves : requests;
    const filtered = statusFilter === "All" ? base : base.filter((r) => r.status === statusFilter);
    if (!isAdmin) {
      return filtered.filter((r) => r.status !== "RESCINDED" || isOwner(r));
    }
    return filtered;
  }, [activeTab, myLeaves, requests, statusFilter, isAdmin, isOwner]);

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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <CalendarOff className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Leave Management Portal</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Submit time-off requests, track HR judgment results, and manage team approvals.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowApplyModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>Apply for Leave</span>
        </button>
      </div>

      {/* Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-2">
          <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">
            Casual Leave
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {leaveBalances.casual.available} Available
            </span>
            <span className="text-xs text-muted-foreground">
              {leaveBalances.casual.used} used of {leaveBalances.casual.total}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-primary h-1.5 rounded-full transition-all"
              style={{ width: `${leaveBalances.casual.pct}%` }}
            ></div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-2">
          <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">
            Sick Leave
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {leaveBalances.sick.available} Available
            </span>
            <span className="text-xs text-muted-foreground">
              {leaveBalances.sick.used} used of {leaveBalances.sick.total}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-emerald-500 h-1.5 rounded-full transition-all"
              style={{ width: `${leaveBalances.sick.pct}%` }}
            ></div>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-card shadow-sm space-y-2">
          <span className="text-[10px] uppercase font-mono font-bold text-muted-foreground">
            Annual / Earned
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono text-foreground">
              {leaveBalances.annual.available} Available
            </span>
            <span className="text-xs text-muted-foreground">
              {leaveBalances.annual.used} used of {leaveBalances.annual.total}
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all"
              style={{ width: `${leaveBalances.annual.pct}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Tab Switcher: "My Applied Leaves" vs "All Team Leaves" */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("my-leaves")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === "my-leaves"
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <History className="h-4 w-4" />
            <span>My Applied Leaves &amp; Judgments ({myLeaves.length})</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveTab("all-leaves")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === "all-leaves"
                  ? "bg-primary text-white shadow-md shadow-primary/20"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>All Team Requests (HR Review)</span>
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {["All", "PENDING", "APPROVED", "REJECTED", "RESCINDED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                statusFilter === st
                  ? "bg-muted text-foreground font-bold border border-border"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              {st === "All" ? "All" : st}
            </button>
          ))}
        </div>
      </div>

      {/* Leave Requests Display */}
      {activeTab === "my-leaves" ? (
        /* Dedicated View: My Applied Leaves & HR Judgments */
        <div className="space-y-4">
          {currentList.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-muted-foreground">
              You have no leave applications under this filter. Click &ldquo;Apply for Leave&rdquo;
              above to submit a new application.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentList.map((req) => (
                <div
                  key={req.id}
                  className="rounded-3xl border border-border bg-card p-5 shadow-sm space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    {/* Header: Type and Status Badge */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold font-mono px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {req.leaveType} Leave
                      </span>

                      <span
                        className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                          req.status === "APPROVED"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                            : req.status === "REJECTED"
                            ? "bg-red-500/10 text-red-500 border-red-500/20"
                            : req.status === "RESCINDED"
                            ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                            : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                        }`}
                      >
                        {req.status === "APPROVED"
                          ? "Approved by HR"
                          : req.status === "REJECTED"
                          ? "Rejected by HR"
                          : req.status === "RESCINDED"
                          ? "Rescinded by You"
                          : "Awaiting HR Review"}
                      </span>
                    </div>

                    {/* Duration & Days */}
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {req.startDate} to {req.endDate}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {req.daysCount} {req.daysCount === 1 ? "day" : "days"} duration
                      </p>
                    </div>

                    {/* Reason */}
                    <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-0.5">
                        Your Stated Reason:
                      </span>
                      <p className="text-foreground italic">&ldquo;{req.reason}&rdquo;</p>
                    </div>

                    {/* HR Judgment Details & Admin Feedback Notes */}
                    {req.status !== "PENDING" && (
                      <div className="p-3 rounded-2xl bg-muted/40 border border-border text-xs space-y-1">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                          HR Judgment &amp; Reviewer Note:
                        </span>
                        <p className="font-semibold text-foreground">
                          {req.status === "APPROVED" ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ✓ Approved by {req.reviewedBy || "HR Admin"}
                            </span>
                          ) : req.status === "REJECTED" ? (
                            <span className="text-destructive">
                              ✗ Rejected by {req.reviewedBy || "HR Admin"}
                            </span>
                          ) : (
                            <span className="text-purple-500">Rescinded</span>
                          )}
                        </p>
                        {req.adminNotes && (
                          <p className="text-muted-foreground text-[11px] mt-1">
                            Feedback: {req.adminNotes}
                          </p>
                        )}
                        {req.reviewedAt && (
                          <span className="text-[9px] text-muted-foreground font-mono block">
                            Reviewed on: {new Date(req.reviewedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions for Pending Requests */}
                  {req.status === "PENDING" && (
                    <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                      <span className="text-muted-foreground text-[11px] italic">
                        Not yet reviewed by HR
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(req)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted font-bold text-xs shadow-sm transition-colors"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit / Rescind</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* All Staff Applications Table (HR Admin Management) */
        <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <th className="py-3 px-4">Employee</th>
                  <th className="py-3 px-4">Leave Type</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Days</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {currentList.map((req) => {
                  const isPending = req.status === "PENDING";

                  return (
                    <tr key={req.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-foreground">{req.employeeName}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          {req.empCode} &bull; {req.department}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-foreground">{req.leaveType}</td>
                      <td className="py-3.5 px-4 font-mono text-muted-foreground">
                        {req.startDate} to {req.endDate}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-foreground">
                        {req.daysCount} {req.daysCount === 1 ? "day" : "days"}
                      </td>
                      <td
                        className="py-3.5 px-4 text-muted-foreground max-w-xs truncate"
                        title={req.reason}
                      >
                        {req.reason}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                            req.status === "APPROVED"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                              : req.status === "REJECTED"
                              ? "bg-red-500/10 text-red-500 border-red-500/20"
                              : req.status === "RESCINDED"
                              ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                              : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {isPending && isAdmin && (
                            <>
                              <button
                                onClick={() => handleReview(req.id, "APPROVED")}
                                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px] hover:bg-emerald-700 transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReview(req.id, "REJECTED")}
                                className="px-2.5 py-1 rounded bg-destructive text-white font-semibold text-[11px] hover:bg-destructive/90 transition-colors"
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {isPending && isOwner(req) && (
                            <button
                              onClick={() => handleOpenEdit(req)}
                              className="px-2.5 py-1 rounded border border-border bg-card hover:bg-muted text-foreground font-semibold text-[11px] transition-colors"
                            >
                              Edit / Rescind
                            </button>
                          )}

                          {!isPending && (
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-muted-foreground italic">
                                {req.reviewedBy ? `Reviewed by ${req.reviewedBy}` : "Completed"}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRecord(req.id)}
                                  className="p-1.5 rounded-lg border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                  title="Remove Leave Record (HR/Admin)"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Apply for Leave Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-5 my-8">
            <button
              onClick={() => setShowApplyModal(false)}
              className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <Calendar className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 border-b border-border pb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                <CalendarOff className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Apply for Leave</h3>
                <p className="text-xs text-muted-foreground">Galactic 3D Additive Operations Staff</p>
              </div>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleApply} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="Casual">Casual Leave (Personal / Urgent)</option>
                  <option value="Sick">Sick Leave (Medical recovery)</option>
                  <option value="Annual">Annual / Earned Leave (Planned vacation)</option>
                  <option value="Maternity">Maternity Leave</option>
                  <option value="Paternity">Paternity Leave</option>
                  <option value="CompOff">Compensatory Off</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDate && e.target.value > endDate) {
                        setEndDate(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">End Date</label>
                  <input
                    type="date"
                    required
                    min={startDate}
                    value={endDate}
                    onChange={(e) => {
                      if (startDate && e.target.value < startDate) {
                        setFormError("Leave End date cannot be before start date.");
                        return;
                      }
                      setFormError("");
                      setEndDate(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Reason / Handover Notes</label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md transition-all"
                >
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Leave Request Modal (With Delete / Rescind Option!) */}
      {editingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-5 my-8">
            <div className="flex items-center gap-3 border-b border-border pb-4">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                <Edit2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Edit Leave Request</h3>
                <p className="text-xs text-muted-foreground">Modify dates, category, or rescind this application</p>
              </div>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Leave Type</label>
                <select
                  value={editLeaveType}
                  onChange={(e) => setEditLeaveType(e.target.value as LeaveType)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="Casual">Casual Leave (Personal / Urgent)</option>
                  <option value="Sick">Sick Leave (Medical recovery)</option>
                  <option value="Annual">Annual / Earned Leave (Planned vacation)</option>
                  <option value="Maternity">Maternity Leave</option>
                  <option value="Paternity">Paternity Leave</option>
                  <option value="CompOff">Compensatory Off</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">Start Date</label>
                  <input
                    type="date"
                    required
                    value={editStartDate}
                    onChange={(e) => {
                      setEditStartDate(e.target.value);
                      if (editEndDate && e.target.value > editEndDate) {
                        setEditEndDate(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-foreground">End Date</label>
                  <input
                    type="date"
                    required
                    min={editStartDate}
                    value={editEndDate}
                    onChange={(e) => {
                      if (editStartDate && e.target.value < editStartDate) {
                        setEditError("Leave End date cannot be before start date.");
                        return;
                      }
                      setEditError("");
                      setEditEndDate(e.target.value);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Reason / Handover Notes</label>
                <textarea
                  rows={3}
                  required
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
                />
              </div>

              {/* Requirement 1: In edit, option to delete/rescind request as long as not reviewed by HR */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border">
                {editingRequest.status === "PENDING" ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteFromEdit(editingRequest)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-white text-xs font-bold transition-all w-full sm:w-auto justify-center"
                    title="Delete / Rescind this unreviewed leave request"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete / Rescind Request</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setEditingRequest(null)}
                    className="px-4 py-2 rounded-xl border border-border text-muted-foreground hover:bg-muted font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={editSubmitting}
                    className="px-5 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md transition-all"
                  >
                    {editSubmitting ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rescind Leave Confirmation Modal */}
      {rescindingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-border pb-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center justify-center">
                <Undo2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Rescind Leave Request</h3>
                <p className="text-xs text-muted-foreground">Withdraw your time-off application</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-muted/40 border border-border/60 text-xs space-y-1.5">
              <p className="font-semibold text-foreground">Request Details:</p>
              <p className="text-muted-foreground font-mono">
                Type: {rescindingRequest.leaveType} &bull; {rescindingRequest.daysCount}{" "}
                {rescindingRequest.daysCount === 1 ? "day" : "days"}
              </p>
              <p className="text-muted-foreground font-mono">
                Period: {rescindingRequest.startDate} to {rescindingRequest.endDate}
              </p>
              <p className="text-muted-foreground italic truncate">
                &ldquo;{rescindingRequest.reason}&rdquo;
              </p>
            </div>

            <p className="text-xs text-muted-foreground">
              Are you sure you want to rescind this leave request? This will cancel your request and
              restore your available leave balance immediately.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setRescindingRequest(null)}
                disabled={rescindSubmitting}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                Keep Request
              </button>
              <button
                type="button"
                onClick={handleConfirmRescind}
                disabled={rescindSubmitting}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md transition-colors"
              >
                {rescindSubmitting ? "Rescinding..." : "Confirm & Rescind Leave"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
