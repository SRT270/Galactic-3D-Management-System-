"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import { Users, UserPlus, Search, Filter, ShieldCheck, Briefcase, Building2, CheckCircle2, Trash2, AlertTriangle } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { Employee, DEPARTMENTS, DEPARTMENT_RESPONSIBILITIES } from "@/features/employees/employee.types";
import { EmployeeService } from "@/features/employees/employee.service";
import { EmployeeTable } from "@/components/employees/EmployeeTable";
import { AddEmployeeDialog } from "@/components/employees/AddEmployeeDialog";
import { EditEmployeeDialog } from "@/components/employees/EditEmployeeDialog";
import { EmployeeProfileModal } from "@/components/employees/EmployeeProfileModal";

export default function EmployeesPage() {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [selectedDept, setSelectedDept] = React.useState("All");
  const [selectedMode, setSelectedMode] = React.useState("All");
  const [statusFilter, setStatusFilter] = React.useState<"active" | "all">("active");

  // Modals state
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [showViewModal, setShowViewModal] = React.useState(false);
  const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = React.useState<Employee | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const data = await EmployeeService.getEmployees({
        search,
        department: selectedDept,
        workMode: selectedMode,
        status: statusFilter,
      });
      setEmployees(data);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    loadEmployees();
  }, [search, selectedDept, selectedMode, statusFilter]);

  const handleEmployeeCreated = (newEmp: Employee) => {
    setEmployees((prev) => [newEmp, ...prev]);
  };

  const handleEmployeeUpdated = (updated: Employee) => {
    setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    if (selectedEmployee?.id === updated.id) {
      setSelectedEmployee(updated);
    }
    if (user?.employeeId && updated.employeeId === user.employeeId) {
      refreshUser();
    }
  };

  const handleToggleStatus = async (emp: Employee) => {
    if (!isAdmin) return;
    const updated = await EmployeeService.toggleEmployeeStatus(emp.id, !emp.isActive);
    handleEmployeeUpdated(updated);
  };

  const handleConfirmDelete = async () => {
    if (!isAdmin || !employeeToDelete) return;
    setDeleting(true);
    try {
      await EmployeeService.deleteEmployee(employeeToDelete.id);
      setEmployees((prev) => prev.filter((e) => e.id !== employeeToDelete.id));
      if (selectedEmployee?.id === employeeToDelete.id) {
        setSelectedEmployee(null);
      }
      setEmployeeToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">Employee Directory</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {employees.length} Records
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Workforce roster for Galactic 3D Additive Manufacturing & Engineering.
            </p>
          </div>
        </div>

        {/* HR/Admin Exclusive Action (Section 5: Add Employee) */}
        {isAdmin ? (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
          >
            <UserPlus className="h-4 w-4" />
            <span>Onboard New Employee</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-muted/40 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-500" />
            <span>Employee Access: Directory Read-Only</span>
          </div>
        )}
      </div>

      {/* Filter and Search Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-2xl border border-border bg-card shadow-sm">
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

        {/* Work Mode Filter */}
        <div>
          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="All">All Work Modes</option>
            <option value="Office">Office</option>
            <option value="WFH">WFH (Remote)</option>
            <option value="Hybrid">Hybrid</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          >
            <option value="active">Active Staff Only</option>
            <option value="all">Include Inactive / Historical</option>
          </select>
        </div>
      </div>

      {/* Department-wise Directory */}
      {loading ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-muted-foreground space-y-2">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Loading Galactic 3D directory...</p>
        </div>
      ) : employees.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-muted-foreground">
          No employee records match the selected search or department filter.
        </div>
      ) : (
        <div className="space-y-6">
          {(selectedDept === "All" ? [...DEPARTMENTS] : [selectedDept]).map((dept) => {
            const deptEmployees = employees.filter((e) => e.department === dept);
            if (deptEmployees.length === 0 && (search.trim() || selectedMode !== "All")) {
              return null;
            }
            const responsibilities = DEPARTMENT_RESPONSIBILITIES[dept] || [];

            return (
              <div
                key={dept}
                className="rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <h3 className="text-base font-bold text-foreground">{dept}</h3>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                        {deptEmployees.length} {deptEmployees.length === 1 ? "Employee" : "Employees"}
                      </span>
                    </div>

                    {responsibilities.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          Responsibilities:
                        </span>
                        {responsibilities.map((resp) => (
                          <span
                            key={resp}
                            className="inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-full bg-muted/60 text-foreground border border-border"
                          >
                            <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                            <span>{resp}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <EmployeeTable
                  employees={deptEmployees}
                  canManage={isAdmin}
                  currentUserEmployeeId={user?.employeeId}
                  onView={(emp) => {
                    setSelectedEmployee(emp);
                    setShowViewModal(true);
                  }}
                  onEdit={(emp) => {
                    setSelectedEmployee(emp);
                    setShowEditModal(true);
                  }}
                  onDelete={(emp) => setEmployeeToDelete(emp)}
                  onToggleStatus={handleToggleStatus}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Add Employee Dialog (HR Only) */}
      <AddEmployeeDialog
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onEmployeeCreated={handleEmployeeCreated}
      />

      {/* Edit Employee Dialog (HR Only) */}
      <EditEmployeeDialog
        isOpen={showEditModal}
        employee={selectedEmployee}
        onClose={() => setShowEditModal(false)}
        onEmployeeUpdated={handleEmployeeUpdated}
      />

      {/* View Profile Modal (Available to All) */}
      <EmployeeProfileModal
        isOpen={showViewModal}
        employee={selectedEmployee}
        onClose={() => setShowViewModal(false)}
        canEdit={isAdmin}
        canDelete={isAdmin && selectedEmployee?.employeeId !== user?.employeeId}
        onEmployeeUpdated={handleEmployeeUpdated}
        onEditClick={() => setShowEditModal(true)}
        onDeleteClick={() => {
          if (selectedEmployee) {
            setEmployeeToDelete(selectedEmployee);
          }
        }}
      />

      {/* Delete Employee Confirmation Dialog (HR Only) */}
      {employeeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Delete Employee</h3>
                <p className="text-xs text-muted-foreground">
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-foreground">{employeeToDelete.fullName}</strong> (
                  <span className="font-mono">{employeeToDelete.employeeId}</span>)? This will also
                  revoke their login access.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setEmployeeToDelete(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-destructive text-white text-xs font-bold hover:bg-destructive/90 transition-colors disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deleting ? "Deleting..." : "Delete Employee"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
