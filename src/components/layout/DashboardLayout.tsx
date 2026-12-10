"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { useAuth } from "@/features/auth/auth-context";
import { AlertTriangle, LogOut, X, RefreshCw, ShieldAlert } from "lucide-react";
import { EmployeeDocumentsService } from "@/features/employees/employee-documents.service";
import { EmployeeDocumentOnboardingModal } from "@/components/employees/EmployeeDocumentOnboardingModal";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout, switchUser, isDemoMode } = useAuth();
  const [showLogoutDialog, setShowLogoutDialog] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const [showDocsModal, setShowDocsModal] = React.useState(false);
  const [documentStorageError, setDocumentStorageError] = React.useState("");

  // Check mandatory document submission for employees upon logging in
  React.useEffect(() => {
    // HR / Admin accounts must NEVER be prompted for employee onboarding document submission
    const isHrOrAdmin =
      user?.role === "ADMIN / HR" ||
      (user?.role as string) === "ADMIN" ||
      user?.department === "Administration & HR" ||
      user?.email?.toLowerCase() === "admin@galactic-3d.com" ||
      user?.email?.toLowerCase().startsWith("admin");

    if (user && !isHrOrAdmin && user.role === "EMPLOYEE") {
      let isCurrent = true;
      const checkDocuments = async () => {
        setDocumentStorageError("");
        try {
          const isComplete = await EmployeeDocumentsService.hasCompletedDocuments(user.employeeId);
          if (isCurrent) setShowDocsModal(!isComplete);
        } catch (error) {
          console.error("Failed to check employee onboarding documents:", error);
          if (isCurrent) {
            setShowDocsModal(false);
            if (
              error instanceof Error &&
              error.message.includes("Supabase onboarding storage is not set up")
            ) {
              setDocumentStorageError(error.message);
            }
          }
        }
      };
      void checkDocuments();
      return () => {
        isCurrent = false;
      };
    } else {
      setShowDocsModal(false);
      setDocumentStorageError("");
    }
  }, [user, isDemoMode]);

  // Protected route check
  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setShowLogoutDialog(false);
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-3">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-mono text-muted-foreground">Authenticating Galactic 3D session...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Sidebar Navigation */}
      <Sidebar
        user={{
          name: user.fullName,
          id: user.employeeId,
          role: user.role,
          email: user.email,
        }}
        onLogoutClick={() => setShowLogoutDialog(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pt-14 lg:pt-0">
        <Header
          user={{
            name: user.fullName,
            id: user.employeeId,
            role: user.role,
            email: user.email,
          }}
          onLogoutClick={() => setShowLogoutDialog(true)}
        />
        <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
          <div className="max-w-[1600px] mx-auto animate-fade-in">
            {documentStorageError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-700 dark:text-amber-400"
              >
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold">Onboarding storage is unavailable</p>
                  <p className="mt-1 text-xs">{documentStorageError}</p>
                </div>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Logout Confirmation Dialog (Section 3.2) */}
      {showLogoutDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setShowLogoutDialog(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive border border-destructive/20 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Confirm Sign Out</h3>
                <p className="text-xs text-muted-foreground">Galactic 3D Enterprise HRMS</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Are you sure you want to end your active session as{" "}
              <span className="font-semibold text-foreground">{user.fullName}</span> (
              <span className="font-mono text-primary">{user.employeeId}</span>)?
              You will need to re-authenticate with your corporate credentials to access the workspace.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowLogoutDialog(false)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                disabled={isLoggingOut}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-destructive text-white text-xs font-semibold hover:bg-destructive/90 transition-colors shadow-sm disabled:opacity-50"
              >
                {isLoggingOut ? (
                  <span>Signing out...</span>
                ) : (
                  <>
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Yes, Sign Out</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory First-Login Document Onboarding Modal */}
      {user && (
        <EmployeeDocumentOnboardingModal
          user={user}
          isOpen={showDocsModal}
          isMandatory
          onComplete={() => setShowDocsModal(false)}
        />
      )}
    </div>
  );
}
