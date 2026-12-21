"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { useAuth } from "@/features/auth/auth-context";
import {
  Settings,
  Moon,
  Sun,
  Monitor,
  ShieldCheck,
  User,
  Lock,
  CheckCircle2,
  AlertCircle,
  Building2,
  Sliders,
  Database,
  Mail,
  Phone,
  FileBadge,
  CreditCard,
  FileText,
  Landmark,
  Check,
  UploadCloud,
} from "lucide-react";
import { AuthService } from "@/features/auth/auth.service";
import { EmployeeService } from "@/features/employees/employee.service";
import { EmployeeDocumentsService } from "@/features/employees/employee-documents.service";
import { EmployeeOnboardingDocuments } from "@/features/employees/employee.types";
import { EmployeeDocumentOnboardingModal } from "@/components/employees/EmployeeDocumentOnboardingModal";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user, updateUserTheme, refreshUser } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";

  const [activeTab, setActiveTab] = React.useState<"personal" | "admin">("personal");

  // Profile Info state
  const [employeeIdInput, setEmployeeIdInput] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [profileEmail, setProfileEmail] = React.useState("");
  const [profilePhone, setProfilePhone] = React.useState("");
  const [profileLoading, setProfileLoading] = React.useState(false);
  const [profileSuccess, setProfileSuccess] = React.useState(false);
  const [profileError, setProfileError] = React.useState("");

  // Statutory Documents state
  const [documents, setDocuments] = React.useState<EmployeeOnboardingDocuments | null>(null);
  const [showDocModal, setShowDocModal] = React.useState(false);

  const loadDocuments = React.useCallback(async (empId?: string) => {
    if (!empId) {
      setDocuments(null);
      return;
    }
    setDocuments(null);
    try {
      const docs = await EmployeeDocumentsService.getEmployeeDocuments(empId);
      setDocuments(docs);
    } catch (error) {
      console.error("Failed to load employee onboarding documents:", error);
    }
  }, []);

  React.useEffect(() => {
    async function loadProfile() {
      if (!user) return;
      const emp = await EmployeeService.getEmployeeById(user.employeeId);
      if (emp) {
        setEmployeeIdInput(emp.employeeId || user.employeeId || "");
        setFirstName(emp.firstName || "");
        setLastName(emp.lastName || "");
        setProfileEmail(emp.email || user.email || "");
        setProfilePhone(emp.phone || "");
        await loadDocuments(emp.employeeId);
      } else {
        setEmployeeIdInput(user.employeeId || "");
        const parts = (user.fullName || "").trim().split(/\s+/);
        setFirstName(parts[0] || "");
        setLastName(parts.slice(1).join(" "));
        setProfileEmail(user.email || "");
        setProfilePhone("");
        await loadDocuments(user.employeeId);
      }
    }
    loadProfile();
  }, [user, loadDocuments]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileError("");
    setProfileSuccess(false);
    setProfileLoading(true);
    try {
      const updated = await EmployeeService.updateOwnProfile({
        employeeId: user.employeeId,
        newEmployeeId: employeeIdInput,
        userId: user.id,
        currentEmail: user.email,
        firstName,
        lastName,
        email: profileEmail,
        phone: profilePhone,
      });
      setEmployeeIdInput(updated.employeeId);
      setFirstName(updated.firstName);
      setLastName(updated.lastName);
      setProfileEmail(updated.email);
      setProfilePhone(updated.phone);
      await loadDocuments(updated.employeeId);
      refreshUser();
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 4000);
    } catch (err: any) {
      setProfileError(err?.message || "Failed to update profile information.");
    } finally {
      setProfileLoading(false);
    }
  };

  const hasDocs = Boolean(documents && documents.isComplete);

  // Password state
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordLoading, setPasswordLoading] = React.useState(false);
  const [passwordSuccess, setPasswordSuccess] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState("");

  // Admin company settings state
  const [companyName, setCompanyName] = React.useState("Galactic 3D Additive Manufacturing Pvt Ltd");
  const [headquarters, setHeadquarters] = React.useState("Cambridge IT Additive Center, Bangalore, India");
  const [workHoursDaily, setWorkHoursDaily] = React.useState("8.0");
  const [autoApproveRemote, setAutoApproveRemote] = React.useState(false);
  const [adminSaved, setAdminSaved] = React.useState(false);

  const handleThemeChange = (newTheme: "light" | "dark" | "system") => {
    setTheme(newTheme);
    updateUserTheme(newTheme);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setPasswordLoading(true);
    try {
      await AuthService.updatePassword(newPassword);
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordError(err?.message || "Failed to change password.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSaveAdminSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminSaved(true);
    setTimeout(() => setAdminSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Settings className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Settings & Preferences</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Personal workstation preferences, security credentials, and company parameters.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-2 text-xs">
        <button
          onClick={() => setActiveTab("personal")}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-medium transition-colors ${
            activeTab === "personal"
              ? "bg-primary text-white font-semibold"
              : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>Personal Preferences</span>
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab("admin")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-medium transition-colors ${
              activeTab === "admin"
                ? "bg-primary text-white font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>Administrative Controls</span>
          </button>
        )}
      </div>

      {activeTab === "personal" ? (
        <>
          {/* Account Profile Card */}
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-sm font-bold text-foreground">Employee Profile Information</h3>
                <p className="text-xs text-muted-foreground">
                  View your assignment and update your name, email, and phone number.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {user?.role}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="p-3.5 rounded-2xl border border-border bg-muted/20">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">Employee ID</span>
                <p className="text-sm font-mono font-bold text-foreground">{user?.employeeId || "G3D-EMP-001"}</p>
              </div>
              <div className="p-3.5 rounded-2xl border border-border bg-muted/20">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">Department</span>
                <p className="text-sm font-semibold text-foreground truncate">{user?.department || "Administration"}</p>
              </div>
              <div className="p-3.5 rounded-2xl border border-border bg-muted/20">
                <span className="text-[10px] font-mono text-muted-foreground uppercase">Designation</span>
                <p className="text-sm font-semibold text-foreground truncate">{user?.designation || "Operations"}</p>
              </div>
            </div>

            {profileSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Your profile details were updated. Your login email has also been updated.</span>
              </div>
            )}

            {profileError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Employee ID *</label>
                <input
                  type="text"
                  required
                  value={employeeIdInput}
                  onChange={(e) => setEmployeeIdInput(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">First Name *</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Email *</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="email"
                      required
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Changing your email updates the email required for login.
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-foreground">Phone Number *</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="tel"
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={profileLoading}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm transition-all disabled:opacity-50"
              >
                {profileLoading ? "Saving..." : "Save Profile Info"}
              </button>
            </form>
          </div>

          {/* Statutory Documents & Compliance */}
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="text-sm font-bold text-foreground">Statutory Documents &amp; Compliance</h3>
                  <p className="text-xs text-muted-foreground">
                    NOC, Aadhar Card, PAN Card, and Payroll Bank Details.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                  {hasDocs ? "Verified Dossier" : "Action Required"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowDocModal(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm transition-all"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>{hasDocs ? "Update Documents" : "Submit Documents Now"}</span>
                </button>
              </div>
            </div>

            {!hasDocs ? (
              <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold">Mandatory Statutory Documents Pending Submission</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Your onboarding dossier is missing NOC, Aadhar card, PAN card, or bank details. Submit them to clear compliance.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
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
                    <strong>Statutory Compliance Verified:</strong> All onboarding documents (NOC, Aadhar, PAN, Bank Details) are on record.
                  </span>
                </div>
                {documents?.submittedAt && (
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    Completed on {new Date(documents.submittedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. NOC */}
              <div className="p-4 rounded-2xl border border-border bg-muted/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <FileBadge className="h-3.5 w-3.5 text-primary" />
                    1. No Objection Certificate (NOC)
                  </span>
                  {documents?.noc?.document ||
                  documents?.noc?.previousOrganization ||
                  documents?.noc?.clearanceRefNumber ||
                  documents?.noc?.issueDate ? (
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Check className="h-3 w-3" /> Submitted
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-amber-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
                {documents?.noc?.document ||
                documents?.noc?.previousOrganization ||
                documents?.noc?.clearanceRefNumber ||
                documents?.noc?.issueDate ? (
                  <div className="text-[11px] space-y-1 text-muted-foreground">
                    {documents.noc.previousOrganization && (
                      <p><strong>Previous Org:</strong> {documents.noc.previousOrganization}</p>
                    )}
                    {documents.noc.clearanceRefNumber && (
                      <p><strong>Ref No:</strong> {documents.noc.clearanceRefNumber}</p>
                    )}
                    {documents.noc.issueDate && (
                      <p><strong>Issue Date:</strong> {documents.noc.issueDate}</p>
                    )}
                    {documents.noc.document && (
                      <p><strong>NOC File:</strong> {documents.noc.document.fileName}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">
                    NOC can be uploaded later.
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
                    <p><strong>Aadhar No:</strong> {documents.aadhar.aadharNumber}</p>
                    <p><strong>Name on Aadhar:</strong> {documents.aadhar.nameOnAadhar}</p>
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
                    <p><strong>PAN Number:</strong> <span className="font-mono">{documents.pan.panNumber}</span></p>
                    <p><strong>Date of Birth (as per PAN):</strong> {documents.pan.dob}</p>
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
                    <p><strong>Bank:</strong> {documents.bankDetails.bankName}</p>
                    <p>
                      <strong>Account:</strong> ••••••••{documents.bankDetails.accountNumber.slice(-4) || "0000"}
                    </p>
                    <p><strong>IFSC:</strong> <span className="font-mono">{documents.bankDetails.ifscCode}</span></p>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic">
                    Corporate payroll disbursement account details pending.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Theme Preference Section */}
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Theme & Interface Appearance</h3>
              <p className="text-xs text-muted-foreground">
                Saved individually per account and restored on login.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleThemeChange("light")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  theme === "light"
                    ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/30"
                    : "border-border bg-card hover:bg-muted/50 text-foreground"
                }`}
              >
                <Sun className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold">Light Theme</p>
                  <p className="text-[11px] text-muted-foreground">Clean industrial slate with Galactic Crimson accents.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleThemeChange("dark")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  theme === "dark"
                    ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/30"
                    : "border-border bg-card hover:bg-muted/50 text-foreground"
                }`}
              >
                <Moon className="h-5 w-5 text-galactic-accent shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold">Dark Theme</p>
                  <p className="text-[11px] text-muted-foreground">Deep Space Charcoal for technical workstations.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleThemeChange("system")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${
                  theme === "system"
                    ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/30"
                    : "border-border bg-card hover:bg-muted/50 text-foreground"
                }`}
              >
                <Monitor className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold">System Default</p>
                  <p className="text-[11px] text-muted-foreground">Matches your operating system's display mode.</p>
                </div>
              </button>
            </div>
          </div>

          {/* Password Management */}
          <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">Password & Credentials</h3>
              <p className="text-xs text-muted-foreground">Change your corporate access credentials.</p>
            </div>

            {passwordSuccess && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Your corporate password was successfully updated.</span>
              </div>
            )}

            {passwordError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md pt-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Current Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Confirm New Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={passwordLoading}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-sm transition-all disabled:opacity-50"
              >
                {passwordLoading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </>
      ) : (
        /* Administrative Tab (HR / Admin Exclusive) */
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-6">
          <div className="border-b border-border pb-4">
            <h3 className="text-sm font-bold text-foreground">Company Parameters & Operational Thresholds</h3>
            <p className="text-xs text-muted-foreground">
              Facility parameters for Galactic 3D Additive Manufacturing Center.
            </p>
          </div>

          {adminSaved && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Administrative parameters saved successfully.</span>
            </div>
          )}

          <form onSubmit={handleSaveAdminSettings} className="space-y-4 max-w-lg text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Corporate Entity Name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Facility & Headquarters Location</label>
              <input
                type="text"
                value={headquarters}
                onChange={(e) => setHeadquarters(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Standard Shift Duration (Hours)</label>
              <input
                type="number"
                step="0.5"
                value={workHoursDaily}
                onChange={(e) => setWorkHoursDaily(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <label className="flex items-center gap-2 pt-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoApproveRemote}
                onChange={(e) => setAutoApproveRemote(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span className="text-foreground">Allow DfAM simulation specialists to auto-log WFH shifts</span>
            </label>

            <div className="pt-3">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-md shadow-primary/20"
              >
                Save System Parameters
              </button>
            </div>
          </form>
        </div>
      )}

      {user && (
        <EmployeeDocumentOnboardingModal
          user={user}
          isOpen={showDocModal}
          onComplete={() => {
            setShowDocModal(false);
            loadDocuments(employeeIdInput || user.employeeId);
          }}
        />
      )}
    </div>
  );
}
