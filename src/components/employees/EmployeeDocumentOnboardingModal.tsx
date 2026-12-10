"use client";

import * as React from "react";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Building,
  CreditCard,
  Landmark,
  ShieldCheck,
  FileBadge,
  Eye,
  Trash2,
  X,
} from "lucide-react";
import { EmployeeDocumentsService } from "@/features/employees/employee-documents.service";
import { EmployeeOnboardingDocuments, UploadedFileRecord } from "@/features/employees/employee.types";
import { UserProfile } from "@/features/auth/auth.types";

interface EmployeeDocumentOnboardingModalProps {
  user: UserProfile;
  isOpen: boolean;
  onComplete: () => void;
}

export function EmployeeDocumentOnboardingModal({
  user,
  isOpen,
  onComplete,
}: EmployeeDocumentOnboardingModalProps) {
  // Document Files
  const [nocFile, setNocFile] = React.useState<UploadedFileRecord | null>(null);
  const [aadharFile, setAadharFile] = React.useState<UploadedFileRecord | null>(null);
  const [panFile, setPanFile] = React.useState<UploadedFileRecord | null>(null);
  const [bankFile, setBankFile] = React.useState<UploadedFileRecord | null>(null);

  // Accompanying form information
  const [aadharNumber, setAadharNumber] = React.useState("");
  const [nameOnAadhar, setNameOnAadhar] = React.useState(user.fullName || "");

  const [panNumber, setPanNumber] = React.useState("");
  const [dob, setDob] = React.useState("");

  const [bankName, setBankName] = React.useState("");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [confirmAccountNumber, setConfirmAccountNumber] = React.useState("");
  const [ifscCode, setIfscCode] = React.useState("");
  const [accountHolderName, setAccountHolderName] = React.useState(user.fullName || "");
  const [branchName, setBranchName] = React.useState("");

  // Status & Validation
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");
  const [loadError, setLoadError] = React.useState("");
  const [loadingExisting, setLoadingExisting] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) return;

    let isCurrent = true;
    setError("");
    setLoadError("");
    setSuccess(false);
    setLoadingExisting(true);

    EmployeeDocumentsService.getEmployeeDocuments(user.employeeId)
      .then((documents) => {
        if (!isCurrent) return;
        setNocFile(documents?.noc?.document || null);
        setAadharFile(documents?.aadhar?.document || null);
        setPanFile(documents?.pan?.document || null);
        setBankFile(documents?.bankDetails?.document || null);
        setAadharNumber(documents?.aadhar?.aadharNumber || "");
        setNameOnAadhar(documents?.aadhar?.nameOnAadhar || user.fullName || "");
        setPanNumber(documents?.pan?.panNumber || "");
        setDob(documents?.pan?.dob || "");
        setBankName(documents?.bankDetails?.bankName || "");
        setAccountNumber(documents?.bankDetails?.accountNumber || "");
        setConfirmAccountNumber(documents?.bankDetails?.accountNumber || "");
        setIfscCode(documents?.bankDetails?.ifscCode || "");
        setAccountHolderName(
          documents?.bankDetails?.accountHolderName || user.fullName || ""
        );
        setBranchName(documents?.bankDetails?.branchName || "");
      })
      .catch((loadError) => {
        console.error("Failed to load saved onboarding documents:", loadError);
        if (isCurrent) {
          setLoadError(
            loadError instanceof Error
              ? `Unable to load saved onboarding details: ${loadError.message}`
              : "Unable to load saved onboarding details."
          );
        }
      })
      .finally(() => {
        if (isCurrent) setLoadingExisting(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [isOpen, user.employeeId, user.fullName]);

  // File Upload Handlers
  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: UploadedFileRecord | null) => void
  ) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!EmployeeDocumentsService.isValidFileType(file)) {
      setError(`"${file.name}" is not a valid format. Please upload an image (PNG, JPG, WEBP) or PDF.`);
      e.target.value = "";
      return;
    }

    try {
      const record = await EmployeeDocumentsService.fileToDataUrl(file);
      setter(record);
    } catch (err: any) {
      setError(err?.message || "Failed to process document file.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!aadharNumber.trim() || aadharNumber.replace(/\s/g, "").length < 12) {
      setError("Please enter a valid 12-digit Aadhar number.");
      return;
    }
    if (!aadharFile?.fileData) {
      setError("Please upload your Aadhar document.");
      return;
    }

    if (!panNumber.trim() || panNumber.trim().length < 10) {
      setError("Please enter a valid 10-character PAN number.");
      return;
    }
    if (!panFile?.fileData) {
      setError("Please upload your PAN document.");
      return;
    }

    if (!bankName.trim() || !accountNumber.trim() || !ifscCode.trim()) {
      setError("Please provide complete bank name, account number, and IFSC code.");
      return;
    }
    if (!accountHolderName.trim() || !dob) {
      setError("Please provide the PAN date of birth and bank account holder name.");
      return;
    }
    if (!bankFile?.fileData) {
      setError("Please upload a bank proof document.");
      return;
    }

    if (accountNumber.trim() !== confirmAccountNumber.trim()) {
      setError("Bank account numbers do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: EmployeeOnboardingDocuments = {
        employeeId: user.employeeId,
        email: user.email,
        submittedAt: new Date().toISOString(),
        isComplete: true,
        noc: {
          document: nocFile,
        },
        aadhar: {
          document: aadharFile,
          aadharNumber: aadharNumber.trim(),
          nameOnAadhar: nameOnAadhar.trim(),
        },
        pan: {
          document: panFile,
          panNumber: panNumber.trim().toUpperCase(),
          dob,
        },
        bankDetails: {
          document: bankFile,
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifscCode: ifscCode.trim().toUpperCase(),
          accountHolderName: accountHolderName.trim(),
          branchName: branchName.trim(),
        },
      };

      await EmployeeDocumentsService.saveEmployeeDocuments(user.employeeId, payload);
      setSuccess(true);
      setTimeout(() => {
        onComplete();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || "Failed to submit onboarding documents.");
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-onboarding-title"
        className="w-full max-w-3xl rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl relative space-y-6 my-8 max-h-[92vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
          <div className="flex min-w-0 items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider">
                  First-Time Sign-In Compliance
                </span>
                <span className="text-[11px] font-mono font-bold text-muted-foreground">
                  {user.employeeId}
                </span>
              </div>
              <h1 id="employee-onboarding-title" className="text-xl font-bold text-foreground mt-1">
                Mandatory Onboarding Document Verification
              </h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                Welcome, <strong className="text-foreground">{user.fullName}</strong>. Upload your Aadhar, PAN, and bank documents with their details to complete onboarding. NOC is optional and can be uploaded later.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="shrink-0 rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            title="Close and continue later"
            aria-label="Close onboarding and continue later"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loadingExisting && (
          <p className="text-xs text-muted-foreground">Loading saved onboarding details...</p>
        )}
        {loadError && (
          <div role="alert" className="text-xs text-destructive">{loadError}</div>
        )}

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs animate-shake">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Required Aadhar, PAN, and bank documents submitted successfully! Initializing workstation...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. NOC (No Objection Certificate) Card */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border bg-muted/20 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <FileBadge className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">No Objection Certificate (NOC)</h2>
                  <p className="text-[11px] text-muted-foreground">You may upload this now or submit it later from your profile.</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                Images or PDF
              </span>
            </div>

            {/* NOC File Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Upload NOC (Image or PDF, optional)</label>
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-border hover:border-primary/60 bg-card cursor-pointer transition-colors text-xs text-muted-foreground hover:text-foreground">
                  <UploadCloud className="h-4 w-4 text-primary" />
                  <span>{nocFile ? "Replace NOC File" : "Upload NOC (PNG, JPG, PDF up to 10MB)"}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    aria-label="Upload NOC"
                    onChange={(e) => handleFileChange(e, setNocFile)}
                    className="hidden"
                  />
                </label>
                {nocFile && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="truncate max-w-[150px] font-mono text-[11px]">{nocFile.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setNocFile(null)}
                      className="p-1 hover:text-destructive"
                      title="Remove file"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. Aadhar Card Section */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border bg-muted/20 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <CreditCard className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">2. Aadhar Card Identification</h2>
                  <p className="text-[11px] text-muted-foreground">Government of India 12-digit Unique Identification</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                Images or PDF
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">12-Digit Aadhar Number *</label>
                <input
                  type="text"
                  required
                  maxLength={14}
                  value={aadharNumber}
                  onChange={(e) => setAadharNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Full Name as per Aadhar *</label>
                <input
                  type="text"
                  required
                  value={nameOnAadhar}
                  onChange={(e) => setNameOnAadhar(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            {/* Aadhar File Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Aadhar Card Copy (Image or PDF)</label>
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-border hover:border-primary/60 bg-card cursor-pointer transition-colors text-xs text-muted-foreground hover:text-foreground">
                  <UploadCloud className="h-4 w-4 text-primary" />
                  <span>{aadharFile ? "Replace Aadhar File" : "Upload Aadhar Front/Back * (PNG, JPG, PDF)"}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setAadharFile)}
                    className="hidden"
                  />
                </label>
                {aadharFile && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="truncate max-w-[150px] font-mono text-[11px]">{aadharFile.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setAadharFile(null)}
                      className="p-1 hover:text-destructive"
                      title="Remove file"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. PAN Card Section */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border bg-muted/20 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">3. Permanent Account Number (PAN Card)</h2>
                  <p className="text-[11px] text-muted-foreground">Income Tax Department Permanent Account Card</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                Images or PDF
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">10-Digit PAN Number *</label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={panNumber}
                  onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground font-mono uppercase focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Date of Birth (as per PAN) *</label>
                <input
                  type="date"
                  required
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            {/* PAN File Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">PAN Card Copy (Image or PDF)</label>
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-border hover:border-primary/60 bg-card cursor-pointer transition-colors text-xs text-muted-foreground hover:text-foreground">
                  <UploadCloud className="h-4 w-4 text-primary" />
                  <span>{panFile ? "Replace PAN File" : "Upload PAN Card * (PNG, JPG, PDF)"}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setPanFile)}
                    className="hidden"
                  />
                </label>
                {panFile && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="truncate max-w-[150px] font-mono text-[11px]">{panFile.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setPanFile(null)}
                      className="p-1 hover:text-destructive"
                      title="Remove file"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4. Bank Details Section */}
          <div className="p-4 sm:p-5 rounded-2xl border border-border bg-muted/20 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Landmark className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-foreground">4. Corporate Payroll & Bank Details</h2>
                  <p className="text-[11px] text-muted-foreground">Salary disbursement and statutory banking records</p>
                </div>
              </div>
              <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary">
                Images or PDF
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-foreground">Bank Name *</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Account Holder Name *</label>
                <input
                  type="text"
                  required
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Bank Account Number *</label>
                <input
                  type="password"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Confirm Account Number *</label>
                <input
                  type="text"
                  required
                  value={confirmAccountNumber}
                  onChange={(e) => setConfirmAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">IFSC Code *</label>
                <input
                  type="text"
                  required
                  maxLength={11}
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground font-mono uppercase focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Branch Name (Optional)</label>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>

            {/* Bank File Upload */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Bank Proof Copy (Cancelled Cheque or Passbook - Image or PDF)</label>
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-border hover:border-primary/60 bg-card cursor-pointer transition-colors text-xs text-muted-foreground hover:text-foreground">
                  <UploadCloud className="h-4 w-4 text-primary" />
                  <span>{bankFile ? "Replace Bank Proof" : "Upload Cheque / Passbook * (PNG, JPG, PDF)"}</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setBankFile)}
                    className="hidden"
                  />
                </label>
                {bankFile && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="truncate max-w-[150px] font-mono text-[11px]">{bankFile.fileName}</span>
                    <button
                      type="button"
                      onClick={() => setBankFile(null)}
                      className="p-1 hover:text-destructive"
                      title="Remove file"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || success || loadingExisting || Boolean(loadError)}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
            >
              {submitting ? (
                <span>Validating & Uploading Documents...</span>
              ) : success ? (
                <span>Verification Complete!</span>
              ) : (
                <>
                  <FileCheck className="h-4 w-4" />
                  <span>Submit Required Documents & Complete Onboarding</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-center text-muted-foreground mt-2">
              Aadhar, PAN, and bank documents are required for onboarding. NOC is optional and can be submitted later.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
