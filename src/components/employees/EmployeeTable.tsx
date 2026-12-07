"use client";

import * as React from "react";
import { Employee } from "@/features/employees/employee.types";
import { Eye, Edit, Trash2, MoreVertical, ShieldCheck, Mail, Phone } from "lucide-react";

interface EmployeeTableProps {
  employees: Employee[];
  canManage: boolean;
  currentUserEmployeeId?: string;
  onView: (emp: Employee) => void;
  onEdit: (emp: Employee) => void;
  onDelete?: (emp: Employee) => void;
  onToggleStatus: (emp: Employee) => void;
}

export function EmployeeTable({
  employees,
  canManage,
  currentUserEmployeeId,
  onView,
  onEdit,
  onDelete,
  onToggleStatus,
}: EmployeeTableProps) {
  if (employees.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center text-xs text-muted-foreground">
        No employee records match the selected search or department filter.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              <th className="py-3 px-4">Employee ID</th>
              <th className="py-3 px-4">Employee</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Work Mode</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {employees.map((emp) => (
              <tr
                key={emp.id}
                className="hover:bg-muted/30 transition-colors group"
              >
                {/* Employee ID */}
                <td className="py-3.5 px-4 font-mono font-bold text-primary whitespace-nowrap">
                  {emp.employeeId}
                </td>

                {/* Name & Title */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold font-mono text-xs shrink-0">
                      {emp.firstName?.[0] || emp.fullName?.[0] || "E"}
                      {emp.lastName?.[0] || ""}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground leading-tight">{emp.fullName}</p>
                      <p className="text-[11px] text-muted-foreground">{emp.designation}</p>
                    </div>
                  </div>
                </td>

                {/* Department */}
                <td className="py-3.5 px-4 text-foreground whitespace-nowrap">
                  {emp.department}
                </td>

                {/* Work Mode */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${
                      emp.workMode === "Office"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : emp.workMode === "WFH"
                        ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                        : "bg-purple-500/10 text-purple-500 border-purple-500/20"
                    }`}
                  >
                    {emp.workMode}
                  </span>
                </td>

                {/* Employment Type */}
                <td className="py-3.5 px-4 text-muted-foreground whitespace-nowrap">
                  {emp.employmentType}
                </td>

                {/* Status */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                      emp.isActive
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-red-500/10 text-red-500 border-red-500/20"
                    }`}
                  >
                    {emp.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => onView(emp)}
                      className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      title="View Profile"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>

                    {canManage && (
                      <>
                        <button
                          onClick={() => onEdit(emp)}
                          className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                          title="Edit Employee (HR Only)"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        {onDelete && emp.employeeId !== currentUserEmployeeId && (
                          <button
                            onClick={() => onDelete(emp)}
                            className="p-1.5 rounded-lg border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                            title="Delete Employee (HR Only)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
