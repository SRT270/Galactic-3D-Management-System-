"use client";

import * as React from "react";
import { X, UserPlus, AlertCircle, CheckCircle2, Sparkles, ShieldCheck, Copy, Check } from "lucide-react";
import { CreateEmployeeInput, DEPARTMENTS, EMPLOYMENT_TYPES, WORK_MODES, Employee } from "@/features/employees/employee.types";
import { validateEmployeeInput } from "@/features/employees/employee.validation";
import { EmployeeService } from "@/features/employees/employee.service";
import { AuthService } from "@/features/auth/auth.service";

interface AddEmployeeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onEmployeeCreated: (employee: Employee) => void;
}

export function AddEmployeeDialog({ isOpen, onClose, onEmployeeCreated }: AddEmployeeDialogProps) {
  const [formData, setFormData] = React.useState<CreateEmployeeInput>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: DEPARTMENTS[0],
    designation: "",
    joiningDate: new Date().toISOString().split("T")[0],
    employmentType: "Full-Time",
    workMode: "Office",
  });

  const [previewId, setPreviewId] = React.useState<string>("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState("");
  const [createdEmployee, setCreatedEmployee] = React.useState<Employee | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setPreviewId(EmployeeService.generateNextEmployeeId());
      setServerError("");
      setErrors({});
      setCreatedEmployee(null);
      setCopied(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const validation = validateEmployeeInput(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await EmployeeService.createEmployee(formData);

      // Register auth account with default password "Galactic@3D"
      try {
        const isHrDept = formData.department === "Administration & HR";
        AuthService.registerEmployee({
          email: formData.email,
          fullName: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
          employeeId: created.employeeId,
          department: formData.department,
          designation: formData.designation,
          role: isHrDept ? "ADMIN / HR" : "EMPLOYEE",
        });
      } catch (authErr: any) {
        // Auth registration failed or user already existed
        console.warn("Auth registration note:", authErr?.message);
      }

      onEmployeeCreated(created);
      setCreatedEmployee(created);
    } catch (err: any) {
      setServerError(err?.message || "Failed to onboard employee.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyCredentials = async () => {
    if (!createdEmployee) return;
    const text = `Galactic 3D HRMS Access\nEmail: ${createdEmployee.email}\nDefault Password: Galactic@3D\nEmployee ID: ${createdEmployee.employeeId}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Gracefully ignore clipboard write rejection
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-6 my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-foreground">HR / Admin Employee Registration</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                Auto ID: {previewId || "Generating..."}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Exclusively authorized for HR and Administration to provision new employees.
            </p>
          </div>
        </div>

        {/* Success Confirmation View */}
        {createdEmployee ? (
          <div className="space-y-5 animate-fade-in py-2">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm">Employee Registered Successfully!</h3>
                <p className="text-xs mt-0.5 text-muted-foreground">
                  The account has been provisioned and is ready for the employee to sign in directly.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-muted/30 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="font-semibold text-foreground">Assigned Credentials & Details:</span>
                <button
                  type="button"
                  onClick={copyCredentials}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-bold text-[11px] hover:bg-primary/20 transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? "Copied" : "Copy Credentials"}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">Employee ID</span>
                  <p className="font-mono font-bold text-primary">{createdEmployee.employeeId}</p>
                </div>
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">Full Name</span>
                  <p className="font-semibold text-foreground">{createdEmployee.fullName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">Corporate Email</span>
                  <p className="font-semibold text-foreground">{createdEmployee.email}</p>
                </div>
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase">Default Password</span>
                  <p className="font-mono font-bold text-emerald-600 dark:text-emerald-400">Galactic@3D</p>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-card border border-border text-[11px] text-muted-foreground">
                📌 <strong>Next Step for Employee:</strong> The employee can now sign in directly at the Sign In page using their corporate email and default password <span className="font-mono text-primary font-bold">Galactic@3D</span>. As soon as they log in, they will be prompted to upload their mandatory NOC, Aadhar, PAN, and Bank details.
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
              >
                Done & Return to Directory
              </button>
            </div>
          </div>
        ) : (
          /* Registration Form for HR / Admin */
          <>
            <div className="p-3 rounded-2xl border border-primary/20 bg-primary/5 space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                HR / Admin Restricted Provisioning
              </span>
              <p className="text-[11px] text-muted-foreground">
                Employees cannot self-register. Register the employee email below. The default password is automatically set to <span className="font-mono text-primary font-bold">Galactic@3D</span>.
              </p>
            </div>

            {serverError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">First Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="e.g. Ramesh"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {errors.firstName && <p className="text-[10px] text-destructive">{errors.firstName}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Last Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="e.g. Patel"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {errors.lastName && <p className="text-[10px] text-destructive">{errors.lastName}</p>}
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="ramesh.patel@galactic-3d.com"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {errors.email && <p className="text-[10px] text-destructive">{errors.email}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98450 12345"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {errors.phone && <p className="text-[10px] text-destructive">{errors.phone}</p>}
                </div>
              </div>

              {/* Department & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Department *</label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Designation *</label>
                  <input
                    type="text"
                    required
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g. Lead Additive Engineer"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {errors.designation && <p className="text-[10px] text-destructive">{errors.designation}</p>}
                </div>
              </div>

              {/* Joining Date, Type, Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Joining Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.joiningDate}
                    onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {errors.joiningDate && <p className="text-[10px] text-destructive">{errors.joiningDate}</p>}
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Employment Type *</label>
                  <select
                    value={formData.employmentType}
                    onChange={(e) => setFormData({ ...formData, employmentType: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    {EMPLOYMENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Work Mode *</label>
                  <select
                    value={formData.workMode}
                    onChange={(e) => setFormData({ ...formData, workMode: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    {WORK_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notice */}
              <div className="p-3 rounded-xl bg-muted/60 border border-border text-[11px] text-muted-foreground">
                🔐 Default login password will be set to: <span className="font-mono text-primary font-bold">Galactic@3D</span>. The employee will directly sign in with this password and will be required to upload their NOC, Aadhar, PAN card, and Bank details as soon as they log in.
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all disabled:opacity-50"
                >
                  {submitting ? "Registering..." : `Register Employee (${previewId})`}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
