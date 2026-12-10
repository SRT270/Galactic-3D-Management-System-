"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Mail, Phone, Calendar, Briefcase, Building2, User, ShieldCheck, CreditCard, Landmark, FileText, FileBadge, Edit2, Trash2 } from "lucide-react";
import { EmployeeService } from "@/features/employees/employee.service";
import { Employee } from "@/features/employees/employee.types";
import { useAuth } from "@/features/auth/auth-context";
import { EmployeeDocumentsService } from "@/features/employees/employee-documents.service";
import { EditEmployeeDialog } from "@/components/employees/EditEmployeeDialog";

export default function EmployeeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [employee, setEmployee] = React.useState<Employee | null>(null);
  const [documents, setDocuments] = React.useState<any>(null);
  const [documentsError, setDocumentsError] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [showEditModal, setShowEditModal] = React.useState(false);

  const downloadDocument = async (file: { fileData: string; fileName: string }) => {
    try {
      const response = await fetch(file.fileData);
      if (!response.ok) throw new Error("Unable to read the submitted document.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = file.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error("Failed to download employee document:", error);
      alert(error instanceof Error ? error.message : "Failed to download document.");
    }
  };

  React.useEffect(() => {
    let isCurrent = true;
    async function load() {
      try {
        if (params?.id) {
          const id = Array.isArray(params.id) ? params.id[0] : params.id;
          const data = await EmployeeService.getEmployeeById(id);
          if (!isCurrent) return;
          setEmployee(data);
          setDocuments(null);
          setDocumentsError("");
          if (data) {
            try {
              const docs = await EmployeeDocumentsService.getEmployeeDocuments(
                data.employeeId,
                isAdmin
              );
              if (isCurrent) setDocuments(docs);
            } catch (error) {
              console.error("Failed to load employee onboarding documents:", error);
              if (isCurrent) {
                setDocumentsError(
                  error instanceof Error ? error.message : "Failed to load employee documents."
                );
              }
            }
          }
        }
      } catch (error) {
        console.error("Failed to load employee profile:", error);
      } finally {
        if (isCurrent) setLoading(false);
      }
    }
    void load();
    return () => {
      isCurrent = false;
    };
  }, [params, isAdmin]);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-muted-foreground">
        Loading employee profile...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center space-y-4">
        <p className="text-sm font-semibold text-foreground">Employee record not found</p>
        <Link
          href="/employees"
          className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Directory</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        href="/employees"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-medium transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Employee Directory</span>
      </Link>

      {/* Main Profile Header */}
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-xl font-bold font-mono">
              {employee.firstName?.[0] || employee.fullName?.[0] || "E"}
              {employee.lastName?.[0] || ""}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-foreground">{employee.fullName}</h1>
                <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  {employee.employeeId}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{employee.designation}</p>
              <p className="text-xs font-semibold text-primary mt-0.5">{employee.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded border ${
                employee.isActive
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-red-500/10 text-red-500 border-red-500/20"
              }`}
            >
              {employee.isActive ? "ACTIVE EMPLOYEE" : "DEACTIVATED"}
            </span>
            {isAdmin && (
              <button
                onClick={() => setShowEditModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
              >
                <Edit2 className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            )}
            {isAdmin && employee.employeeId !== user?.employeeId && (
              <button
                onClick={async () => {
                  if (!confirm(`Permanently delete ${employee.fullName} (${employee.employeeId})?`)) {
                    return;
                  }
                  await EmployeeService.deleteEmployee(employee.id);
                  router.push("/employees");
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-destructive text-white text-xs font-semibold hover:bg-destructive/90 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>
        </div>

        {/* Detailed Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-primary" />
              Email
            </span>
            <p className="text-sm font-semibold text-foreground">{employee.email}</p>
          </div>

          <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-primary" />
              Primary Contact
            </span>
            <p className="text-sm font-semibold text-foreground font-mono">{employee.phone}</p>
          </div>

          <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              Joining Date
            </span>
            <p className="text-sm font-semibold text-foreground font-mono">{employee.joiningDate}</p>
          </div>

          <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-primary" />
              Work Allocation
            </span>
            <p className="text-sm font-semibold text-foreground">
              {employee.employmentType} ({employee.workMode})
            </p>
          </div>
        </div>

        {/* Statutory Compliance & Onboarding Documents */}
        <div className="rounded-2xl border border-border bg-muted/20 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Statutory Onboarding & Compliance Documents</h3>
                <p className="text-xs text-muted-foreground">Aadhar, PAN, and bank details are required. NOC can be uploaded later.</p>
              </div>
            </div>
            <span
              className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded border ${
                documents?.isComplete
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-500 border-amber-500/20"
              }`}
            >
              {documents?.isComplete
                ? "SUBMITTED & VERIFIED"
                : documentsError
                ? "LOAD ERROR"
                : "PENDING UPLOAD"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* NOC */}
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center gap-1.5">
                <FileBadge className="h-3.5 w-3.5 text-primary" />
                No Objection Certificate (NOC)
              </span>
              <p className="font-semibold text-foreground">
                {documents?.noc?.document?.fileName || "Optional — can be uploaded later"}
              </p>
            </div>

            {/* Aadhar */}
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-primary" />
                Aadhar Card
              </span>
              <p className="font-semibold text-foreground font-mono">
                {documents?.aadhar?.aadharNumber || "Not submitted"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Name: {documents?.aadhar?.nameOnAadhar || employee.fullName}
              </p>
            </div>

            {/* PAN Card */}
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" />
                PAN Card
              </span>
              <p className="font-semibold text-foreground font-mono">
                {documents?.pan?.panNumber || "Not submitted"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                DOB: {documents?.pan?.dob || "N/A"}
              </p>
            </div>

            {/* Bank Details */}
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
              <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center gap-1.5">
                <Landmark className="h-3.5 w-3.5 text-primary" />
                Bank Account & Payroll
              </span>
              <p className="font-semibold text-foreground">
                {documents?.bankDetails?.bankName || "Not submitted"}
              </p>
              <p className="text-[11px] font-mono text-muted-foreground">
                A/C: {documents?.bankDetails?.accountNumber || "N/A"} • IFSC: {documents?.bankDetails?.ifscCode || "N/A"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">Submitted document files</h3>
            <p className="text-xs text-muted-foreground">
              HR/Admin access only. Download files submitted by this employee.
            </p>
          </div>
          {documentsError && (
            <p role="alert" className="text-xs text-destructive">{documentsError}</p>
          )}
          {!documentsError && !documents?.isComplete && (
            <p className="text-xs text-muted-foreground">
              No onboarding documents have been submitted for this employee.
            </p>
          )}
          {documents?.isComplete && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {([
                ["NOC", documents.noc?.document],
                ["Aadhar Card", documents.aadhar?.document],
                ["PAN Card", documents.pan?.document],
                ["Bank Proof", documents.bankDetails?.document],
              ] as const).map(([label, file]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3"
                >
                  <span className="min-w-0 truncate text-xs text-foreground">
                    {file?.fileName || `${label}: no file attached`}
                  </span>
                  {file?.fileData && (
                    <button
                      type="button"
                      onClick={() => void downloadDocument(file)}
                      className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                    >
                      Download
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isAdmin && (
        <EditEmployeeDialog
          isOpen={showEditModal}
          employee={employee}
          onClose={() => setShowEditModal(false)}
          onEmployeeUpdated={(updated) => {
            setEmployee(updated);
            if (user?.employeeId && updated.employeeId === user.employeeId) {
              refreshUser();
            }
          }}
        />
      )}
    </div>
  );
}
