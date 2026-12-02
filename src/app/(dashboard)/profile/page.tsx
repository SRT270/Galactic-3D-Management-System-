"use client";

import * as React from "react";
import {
  User,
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
  AlertCircle,
  UploadCloud,
  Edit2,
  Check,
  X,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { EmployeeService } from "@/features/employees/employee.service";
import { EmployeeDocumentsService } from "@/features/employees/employee-documents.service";
import { Employee, EmployeeOnboardingDocuments } from "@/features/employees/employee.types";
import { EmployeeDocumentOnboardingModal } from "@/components/employees/EmployeeDocumentOnboardingModal";
import { EditEmployeeDialog } from "@/components/employees/EditEmployeeDialog";
import { EditOwnProfileDialog } from "@/components/employees/EditOwnProfileDialog";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [employee, setEmployee] = React.useState<Employee | null>(null);
  const [documents, setDocuments] = React.useState<EmployeeOnboardingDocuments | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [showDocModal, setShowDocModal] = React.useState(false);
  const [showEditModal, setShowEditModal] = React.useState(false);
  const [showEditOwnModal, setShowEditOwnModal] = React.useState(false);
  const [profileSavedNotice, setProfileSavedNotice] = React.useState(false);

  const loadProfileData = React.useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const emp = await EmployeeService.getEmployeeById(user.employeeId);
      setEmployee(emp);

      const docs = EmployeeDocumentsService.getEmployeeDocuments(user.employeeId);
      setDocuments(docs);
    } finally {
      setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const hasDocs = documents && documents.isComplete;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-lg">
            {user?.fullName
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2) || "U"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">{user?.fullName || "Employee Profile"}</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {user?.employeeId}
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                {user?.role}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Personal dossier, employment information, statutory records, and document verification status.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <button
              onClick={() => setShowEditOwnModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-sm"
            >
              <Edit2 className="h-3.5 w-3.5 text-primary" />
              <span>Edit My Info</span>
            </button>
          )}

          {isAdmin && employee && (
            <button
              onClick={() => setShowEditModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors shadow-sm"
            >
              <Edit2 className="h-3.5 w-3.5 text-primary" />
              <span>Edit Details (HR/Admin)</span>
            </button>
          )}

          {!hasDocs && (
            <button
              onClick={() => setShowDocModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-md shadow-primary/20 transition-all"
            >
              <UploadCloud className="h-4 w-4" />
              <span>Submit Pending Documents</span>
            </button>
          )}
        </div>
      </div>

      {profileSavedNotice && (
        <div className="p-3.5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center gap-2.5 text-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Profile information updated successfully. Your login email has also been synced.</span>
        </div>
      )}

      {/* Document Submission Status Alert */}
      {!hasDocs ? (
        <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <div>
              <h4 className="text-xs font-bold">Mandatory Statutory Documents Pending Submission</h4>
              <p className="text-[11px] text-muted-foreground">
                Your onboarding dossier is missing NOC, Aadhar card, PAN card, or bank details. Submit them to clear corporate compliance.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowDocModal(true)}
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors shrink-0 shadow-sm"
          >
            Submit Documents Now
          </button>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              <strong>Statutory Compliance Verified:</strong> All onboarding documents (NOC, Aadhar, PAN, Bank Details) are verified on record.
            </span>
          </div>
          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
            Completed on {new Date(documents.submittedAt).toLocaleDateString()}
          </span>
        </div>
      )}

      {/* Main Grid: Overview + Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Essential Info Card */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-5">
          <div className="text-center pb-4 border-b border-border space-y-2">
            <div className="w-20 h-20 rounded-3xl bg-primary/10 text-primary border border-primary/20 mx-auto flex items-center justify-center font-bold text-2xl shadow-inner">
              {user?.fullName
                ?.split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2) || "U"}
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">{user?.fullName}</h3>
              <p className="text-xs text-muted-foreground">{employee?.designation || user?.designation}</p>
            </div>
            <div className="flex items-center justify-center gap-1.5 pt-1">
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {user?.employeeId}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                {employee?.isActive ? "Active" : "Active"}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Mail className="h-4 w-4 text-primary shrink-0" />
              <span className="truncate">{employee?.email || user?.email}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <Phone className="h-4 w-4 text-primary shrink-0" />
              <span>{employee?.phone || "+91 98450 11000"}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <Building2 className="h-4 w-4 text-primary shrink-0" />
              <span>{employee?.department || user?.department}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <Briefcase className="h-4 w-4 text-primary shrink-0" />
              <span>{employee?.employmentType || "Full-Time"}</span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <MapPin className="h-4 w-4 text-primary shrink-0" />
              <span>{employee?.workMode || "Office"} Work Mode</span>
            </div>
            <div className="flex items-center gap-3 text-muted-foreground">
              <Calendar className="h-4 w-4 text-primary shrink-0" />
              <span>Joined on {employee?.joiningDate || "2023-01-15"}</span>
            </div>
          </div>
        </div>

        {/* Right Columns: Statutory Documents & Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Statutory Documents Dossier */}
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Statutory Documents & Compliance</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                {hasDocs ? "Verified Dossier" : "Action Required"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. NOC */}
              <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileBadge className="h-3.5 w-3.5 text-primary" />
                    1. No Objection Certificate (NOC)
                  </span>
                  {documents?.noc ? (
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Submitted
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-amber-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
                {documents?.noc ? (
                  <div className="text-[11px] space-y-1 text-muted-foreground">
                    <p>
                      <strong>Previous Org:</strong> {documents.noc.previousOrganization}
                    </p>
                    <p>
                      <strong>Ref No:</strong> {documents.noc.clearanceRefNumber}
                    </p>
                    <p>
                      <strong>Issue Date:</strong> {documents.noc.issueDate}
                    </p>
                    {documents.noc.document && (
                      <span className="inline-block mt-1 text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                        📄 {documents.noc.document.fileName}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">
                    Clearance from previous institution pending upload.
                  </p>
                )}
              </div>

              {/* 2. Aadhar Card */}
              <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-primary" />
                    2. Aadhar Card ID
                  </span>
                  {documents?.aadhar ? (
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Submitted
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-amber-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
                {documents?.aadhar ? (
                  <div className="text-[11px] space-y-1 text-muted-foreground">
                    <p>
                      <strong>Aadhar No:</strong> {documents.aadhar.aadharNumber}
                    </p>
                    <p>
                      <strong>Name on Aadhar:</strong> {documents.aadhar.nameOnAadhar}
                    </p>
                    {documents.aadhar.document && (
                      <span className="inline-block mt-1 text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                        📄 {documents.aadhar.document.fileName}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">
                    12-digit government identification copy pending upload.
                  </p>
                )}
              </div>

              {/* 3. PAN Card */}
              <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-primary" />
                    3. PAN Card Identification
                  </span>
                  {documents?.pan ? (
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Submitted
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-amber-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
                {documents?.pan ? (
                  <div className="text-[11px] space-y-1 text-muted-foreground">
                    <p>
                      <strong>PAN Number:</strong> <span className="font-mono">{documents.pan.panNumber}</span>
                    </p>
                    <p>
                      <strong>Date of Birth:</strong> {documents.pan.dob}
                    </p>
                    {documents.pan.document && (
                      <span className="inline-block mt-1 text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                        📄 {documents.pan.document.fileName}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">
                    Income Tax Department PAN record pending upload.
                  </p>
                )}
              </div>

              {/* 4. Bank Details */}
              <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Landmark className="h-3.5 w-3.5 text-primary" />
                    4. Payroll Bank Account
                  </span>
                  {documents?.bankDetails ? (
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Submitted
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-amber-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
                {documents?.bankDetails ? (
                  <div className="text-[11px] space-y-1 text-muted-foreground">
                    <p>
                      <strong>Bank:</strong> {documents.bankDetails.bankName}
                    </p>
                    <p>
                      <strong>Account:</strong> ••••••••
                      {documents.bankDetails.accountNumber.slice(-4) || "0000"}
                    </p>
                    <p>
                      <strong>IFSC:</strong> <span className="font-mono">{documents.bankDetails.ifscCode}</span>
                    </p>
                    <p>
                      <strong>Branch:</strong> {documents.bankDetails.branchName || "Main Branch"}
                    </p>
                    {documents.bankDetails.document && (
                      <span className="inline-block mt-1 text-[10px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                        📄 {documents.bankDetails.document.fileName}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">
                    Corporate payroll disbursement account details pending.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Onboarding Documents Modal for Submission */}
      {user && (
        <EmployeeDocumentOnboardingModal
          user={user}
          isOpen={showDocModal}
          onComplete={() => {
            setShowDocModal(false);
            loadProfileData();
          }}
        />
      )}

      {/* Edit Own Contact / Personal Info Dialog (Available to All Users) */}
      <EditOwnProfileDialog
        isOpen={showEditOwnModal}
        user={user}
        employee={employee}
        onClose={() => setShowEditOwnModal(false)}
        onProfileUpdated={(updated) => {
          setEmployee(updated);
          refreshUser();
          setProfileSavedNotice(true);
          setTimeout(() => setProfileSavedNotice(false), 4000);
          loadProfileData();
        }}
      />

      {/* HR Edit Employee Dialog */}
      {employee && (
        <EditEmployeeDialog
          isOpen={showEditModal}
          employee={employee}
          onClose={() => setShowEditModal(false)}
          onEmployeeUpdated={(updated) => {
            setEmployee(updated);
            refreshUser();
            setProfileSavedNotice(true);
            setTimeout(() => setProfileSavedNotice(false), 4000);
            loadProfileData();
          }}
        />
      )}
    </div>
  );
}
