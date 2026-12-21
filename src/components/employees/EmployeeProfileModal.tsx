"use client";

import * as React from "react";
import {
  X,
  Mail,
  Phone,
  Calendar,
  Building2,
  Briefcase,
  MapPin,
  CheckCircle2,
  Clock,
  ShieldCheck,
  FileCheck,
  CreditCard,
  Landmark,
  FileText,
  FileBadge,
  Eye,
  Download,
  ExternalLink,
} from "lucide-react";
import {
  Employee,
  EmployeeOnboardingDocuments,
} from "@/features/employees/employee.types";
import { EmployeeDocumentsService } from "@/features/employees/employee-documents.service";
import { EmployeeService } from "@/features/employees/employee.service";

interface EmployeeProfileModalProps {
  isOpen: boolean;
  employee: Employee | null;
  onClose: () => void;
  onEditClick?: () => void;
  onDeleteClick?: () => void;
  onEmployeeUpdated?: (employee: Employee) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function EmployeeProfileModal({
  isOpen,
  employee,
  onClose,
  onEditClick,
  onDeleteClick,
  onEmployeeUpdated,
  canEdit = false,
  canDelete = false,
}: EmployeeProfileModalProps) {
  const [documents, setDocuments] = React.useState<EmployeeOnboardingDocuments | null>(null);
  const [documentsLoading, setDocumentsLoading] = React.useState(false);
  const [documentsError, setDocumentsError] = React.useState("");
  const [dateOfBirthDraft, setDateOfBirthDraft] = React.useState("");
  const [dateOfBirthSaving, setDateOfBirthSaving] = React.useState(false);
  const [dateOfBirthError, setDateOfBirthError] = React.useState("");
  const [dateOfBirthSaved, setDateOfBirthSaved] = React.useState(false);
  const [previewDoc, setPreviewDoc] = React.useState<{ name: string; url: string; type: string } | null>(null);

  React.useEffect(() => {
    let isCurrent = true;
    if (isOpen && employee) {
      setDocuments(null);
      setDocumentsError("");
      setDateOfBirthDraft(employee.dateOfBirth ?? "");
      setDateOfBirthError("");
      setDateOfBirthSaved(false);
      setDocumentsLoading(true);
      EmployeeDocumentsService.getEmployeeDocuments(employee.employeeId)
        .then((docs) => {
          if (isCurrent) {
            setDocuments(docs);
          }
        })
        .catch((error) => {
          console.error("Failed to load employee onboarding documents:", error);
          if (isCurrent) {
            setDocumentsError(
              error instanceof Error ? error.message : "Failed to load onboarding documents."
            );
          }
        })
        .finally(() => {
          if (isCurrent) setDocumentsLoading(false);
        });
    } else {
      setDocumentsLoading(false);
      if (!employee) setDocuments(null);
    }
    return () => {
      isCurrent = false;
    };
  }, [employee, isOpen]);

  const handleSaveDateOfBirth = async () => {
    if (!employee) return;
    setDateOfBirthError("");
    setDateOfBirthSaved(false);

    if (!dateOfBirthDraft) {
      setDateOfBirthError("Enter a Date of Birth before saving.");
      return;
    }

    setDateOfBirthSaving(true);
    try {
      const updatedEmployee = await EmployeeService.updateEmployee(employee.id, {
        dateOfBirth: dateOfBirthDraft,
      });
      setDateOfBirthDraft(updatedEmployee.dateOfBirth ?? "");
      onEmployeeUpdated?.(updatedEmployee);
      setDateOfBirthSaved(true);
    } catch (error) {
      setDateOfBirthError(
        error instanceof Error ? error.message : "Failed to update Date of Birth.",
      );
    } finally {
      setDateOfBirthSaving(false);
    }
  };

  const handleDownload = async (
    record: { fileData?: string; fileName?: string; fileType?: string } | null | undefined,
    defaultName: string
  ) => {
    if (!record?.fileData) {
      alert("No document file attached for this item.");
      return;
    }
    try {
      const response = await fetch(record.fileData);
      if (!response.ok) throw new Error("Unable to read the submitted document.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = record.fileName || defaultName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      console.error("Failed to download employee document:", error);
      alert(error instanceof Error ? error.message : "Failed to download document.");
    }
  };

  const handlePreview = (record: { fileData?: string; fileName?: string; fileType?: string } | null | undefined, defaultName: string) => {
    if (!record?.fileData) {
      alert("No document file attached for this item.");
      return;
    }
    setPreviewDoc({
      name: record.fileName || defaultName,
      url: record.fileData,
      type: record.fileType || "application/pdf",
    });
  };

  if (!isOpen || !employee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-6 my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-xl font-bold font-mono">
              {employee.firstName?.[0] || employee.fullName?.[0] || "E"}
              {employee.lastName?.[0] || ""}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-foreground">{employee.fullName}</h2>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                  {employee.employeeId}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{employee.designation}</p>
              <p className="text-xs font-medium text-primary mt-0.5">{employee.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-mono font-bold px-2 py-1 rounded border ${
                employee.isActive
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-red-500/10 text-red-500 border-red-500/20"
              }`}
            >
              {employee.isActive ? "ACTIVE" : "DEACTIVATED"}
            </span>

            {canEdit && (
              <button
                onClick={() => {
                  onClose();
                  onEditClick?.();
                }}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary-hover transition-colors"
              >
                Edit
              </button>
            )}

            {canDelete && (
              <button
                onClick={() => {
                  onClose();
                  onDeleteClick?.();
                }}
                className="px-3 py-1 text-xs font-semibold rounded-lg bg-destructive text-white hover:bg-destructive/90 transition-colors"
              >
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Core Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Mail className="h-3 w-3 text-primary" />
              Email
            </span>
            <p className="font-semibold text-foreground truncate">{employee.email}</p>
          </div>

          <div className="p-3.5 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Phone className="h-3 w-3 text-primary" />
              Phone Number
            </span>
            <p className="font-semibold text-foreground font-mono">{employee.phone}</p>
          </div>

          <div className="p-3.5 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-3 w-3 text-primary" />
              Date of Birth
            </span>
            {canEdit ? (
              <>
                <input
                  type="date"
                  aria-label="Date of Birth"
                  value={dateOfBirthDraft}
                  disabled={dateOfBirthSaving}
                  onChange={(event) => {
                    setDateOfBirthDraft(event.target.value);
                    setDateOfBirthError("");
                    setDateOfBirthSaved(false);
                  }}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-2 font-mono text-xs text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveDateOfBirth()}
                    disabled={dateOfBirthSaving || !dateOfBirthDraft}
                    className="rounded-md bg-primary px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {dateOfBirthSaving ? "Saving..." : "Save DOB"}
                  </button>
                  {dateOfBirthSaved && (
                    <span className="text-[10px] font-semibold text-emerald-600" role="status">
                      Saved
                    </span>
                  )}
                </div>
                {dateOfBirthError && (
                  <p className="text-[10px] text-destructive" role="alert">
                    {dateOfBirthError}
                  </p>
                )}
              </>
            ) : (
              <p className="font-semibold text-foreground font-mono">
                {employee.dateOfBirth || "Not provided"}
              </p>
            )}
          </div>

          <div className="p-3.5 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-3 w-3 text-primary" />
              Joining Date
            </span>
            <p className="font-semibold text-foreground font-mono">{employee.joiningDate}</p>
          </div>

          <div className="p-3.5 rounded-2xl border border-border bg-muted/20 space-y-1">
            <span className="text-[10px] uppercase font-mono text-muted-foreground flex items-center gap-1.5">
              <Briefcase className="h-3 w-3 text-primary" />
              Employment Type & Mode
            </span>
            <p className="font-semibold text-foreground">
              {employee.employmentType} • {employee.workMode}
            </p>
          </div>
        </div>

        {/* Statutory Onboarding Documents & Banking (NOC, Aadhar, PAN, Bank Details) */}
        <div className="rounded-2xl border border-border bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>Statutory Compliance & Onboarding Documents</span>
            </h4>
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                documents?.isComplete
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-500 border-amber-500/20"
              }`}
            >
              {documents?.isComplete
                ? "VERIFIED / COMPLETE"
                : documentsError
                ? "LOAD ERROR"
                : documentsLoading
                ? "LOADING"
                : "PENDING UPLOAD"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* NOC */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1 font-bold">
                    <FileBadge className="h-3.5 w-3.5 text-primary" />
                    1. NOC Document
                  </span>
                  {documents?.noc?.document ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Attached</span>
                  ) : (
                    <span className="text-muted-foreground">Info Only</span>
                  )}
                </span>
                <p className="font-semibold text-foreground truncate mt-1">
                  {documents?.noc?.previousOrganization || "Not provided"}
                </p>
                <p className="text-[10px] font-mono text-muted-foreground truncate">
                  Ref: {documents?.noc?.clearanceRefNumber || "N/A"} • Date: {documents?.noc?.issueDate || "N/A"}
                </p>
              </div>

              {documents?.noc?.document ? (
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[130px]">
                    📄 {documents.noc.document.fileName}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreview(documents.noc.document, "NOC_Document")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[10px] font-semibold transition-colors"
                      title="View / Preview Document"
                    >
                      <Eye className="h-3 w-3" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(documents.noc.document, "NOC_Document")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted hover:bg-muted/80 text-foreground text-[10px] font-semibold transition-colors"
                      title="Download Document"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Aadhar */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1 font-bold">
                    <CreditCard className="h-3.5 w-3.5 text-primary" />
                    2. Aadhar Card
                  </span>
                  {documents?.aadhar?.document ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Attached</span>
                  ) : (
                    <span className="text-muted-foreground">Info Only</span>
                  )}
                </span>
                <p className="font-semibold text-foreground font-mono mt-1">
                  {documents?.aadhar?.aadharNumber || "Not provided"}
                </p>
                <p className="text-[10px] text-muted-foreground truncate">
                  Name: {documents?.aadhar?.nameOnAadhar || employee.fullName}
                </p>
              </div>

              {documents?.aadhar?.document ? (
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[130px]">
                    📄 {documents.aadhar.document.fileName}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreview(documents.aadhar.document, "Aadhar_Card")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[10px] font-semibold transition-colors"
                      title="View / Preview Document"
                    >
                      <Eye className="h-3 w-3" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(documents.aadhar.document, "Aadhar_Card")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted hover:bg-muted/80 text-foreground text-[10px] font-semibold transition-colors"
                      title="Download Document"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* PAN */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1 font-bold">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    3. PAN Card
                  </span>
                  {documents?.pan?.document ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Attached</span>
                  ) : (
                    <span className="text-muted-foreground">Info Only</span>
                  )}
                </span>
                <p className="font-semibold text-foreground font-mono mt-1">
                  {documents?.pan?.panNumber || "Not provided"}
                </p>
                <p className="text-[10px] text-muted-foreground truncate">
                  PAN DOB: {documents?.pan?.dob || "N/A"}
                </p>
              </div>

              {documents?.pan?.document ? (
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[130px]">
                    📄 {documents.pan.document.fileName}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreview(documents.pan.document, "PAN_Card")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[10px] font-semibold transition-colors"
                      title="View / Preview Document"
                    >
                      <Eye className="h-3 w-3" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(documents.pan.document, "PAN_Card")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted hover:bg-muted/80 text-foreground text-[10px] font-semibold transition-colors"
                      title="Download Document"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Bank Details */}
            <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-muted-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1 font-bold">
                    <Landmark className="h-3.5 w-3.5 text-primary" />
                    4. Bank & Payroll
                  </span>
                  {documents?.bankDetails?.document ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Attached</span>
                  ) : (
                    <span className="text-muted-foreground">Info Only</span>
                  )}
                </span>
                <p className="font-semibold text-foreground truncate mt-1">
                  {documents?.bankDetails?.bankName || "Not provided"}
                </p>
                <p className="text-[10px] font-mono text-muted-foreground truncate">
                  A/C: {documents?.bankDetails?.accountNumber ? `••••${documents.bankDetails.accountNumber.slice(-4)}` : "N/A"} • IFSC: {documents?.bankDetails?.ifscCode || "N/A"}
                </p>
              </div>

              {documents?.bankDetails?.document ? (
                <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[130px]">
                    📄 {documents.bankDetails.document.fileName}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreview(documents.bankDetails.document, "Bank_Proof")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 text-[10px] font-semibold transition-colors"
                      title="View / Preview Document"
                    >
                      <Eye className="h-3 w-3" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(documents.bankDetails.document, "Bank_Proof")}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-muted hover:bg-muted/80 text-foreground text-[10px] font-semibold transition-colors"
                      title="Download Document"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Attendance & Leave Quick Overview */}
        <div className="rounded-2xl border border-border bg-muted/30 p-4 space-y-3">
          <h4 className="text-xs font-bold text-foreground">Workforce Snapshot (Current Cycle)</h4>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-card border border-border">
              <p className="text-[10px] uppercase font-mono text-muted-foreground">Office Attendance</p>
              <p className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">0%</p>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border">
              <p className="text-[10px] uppercase font-mono text-muted-foreground">Leave Taken</p>
              <p className="text-base font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">0 Days</p>
            </div>
            <div className="p-2.5 rounded-xl bg-card border border-border">
              <p className="text-[10px] uppercase font-mono text-muted-foreground">Active Tasks</p>
              <p className="text-base font-bold font-mono text-blue-600 dark:text-blue-400 mt-1">0 Pending</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted"
          >
            Close Profile
          </button>
        </div>
      </div>

      {/* Document Preview Viewer Lightbox */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-4xl max-h-[90vh] rounded-3xl border border-border bg-card p-6 shadow-2xl flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-bold text-foreground">{previewDoc.name}</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                  {previewDoc.type}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void handleDownload(
                      { fileData: previewDoc.url, fileName: previewDoc.name },
                      previewDoc.name
                    );
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto rounded-2xl bg-muted/30 border border-border flex items-center justify-center min-h-[400px]">
              {previewDoc.type.includes("pdf") ? (
                <iframe
                  src={previewDoc.url}
                  className="w-full h-[600px] rounded-xl border-none"
                  title={previewDoc.name}
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.name}
                  className="max-h-[600px] max-w-full object-contain rounded-xl shadow-md"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
