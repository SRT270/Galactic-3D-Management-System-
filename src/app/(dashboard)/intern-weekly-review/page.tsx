"use client";

export const dynamic = "force-dynamic";

import * as React from "react";
import Image from "next/image";
import { ClipboardCheck, Download, FileText, Plus, ShieldCheck } from "lucide-react";
import { InternWeeklyReviewForm } from "@/components/intern-weekly-review/InternWeeklyReviewForm";
import { useAuth } from "@/features/auth/auth-context";
import { Employee } from "@/features/employees/employee.types";
import { EmployeeService } from "@/features/employees/employee.service";
import { InternWeeklyReviewService } from "@/features/intern-weekly-review/intern-weekly-review.service";
import {
  InternReviewDetails,
  InternWeeklyReview,
  MentorReviewDetails,
} from "@/features/intern-weekly-review/intern-weekly-review.types";

export default function InternWeeklyReviewPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN / HR";
  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [reviews, setReviews] = React.useState<InternWeeklyReview[]>([]);
  const [selectedReview, setSelectedReview] = React.useState<InternWeeklyReview | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");
  const [saveNotice, setSaveNotice] = React.useState("");
  const [pdfError, setPdfError] = React.useState("");
  const [downloadingPdf, setDownloadingPdf] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    const loadPageData = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const [employeeRecords, reviewRecords] = await Promise.all([
          EmployeeService.getEmployees({ status: "active" }),
          InternWeeklyReviewService.getReviews(),
        ]);
        if (active) {
          setEmployees(employeeRecords);
          setReviews(reviewRecords);
        }
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Failed to load intern weekly reviews.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPageData();
    return () => {
      active = false;
    };
  }, []);

  const currentEmployee =
    employees.find((employee) => employee.userId === user?.id) ??
    employees.find((employee) => employee.employeeId === user?.employeeId) ??
    null;

  const canEditIntern = !!(
    currentEmployee &&
    (!selectedReview || selectedReview.internEmployeeId === currentEmployee.id)
  );
  const canEditMentor = !!(isAdmin && selectedReview);
  const hrMentor = isAdmin
    ? currentEmployee
    : employees.find(
        (employee) =>
          employee.isActive && employee.department.trim() === "Administration & HR",
      ) ?? null;
  const mentorName =
    selectedReview?.internData.mentorName ||
    employees.find((employee) => employee.id === selectedReview?.mentorEmployeeId)?.fullName ||
    hrMentor?.fullName ||
    "";

  const saveInternSections = async (internData: InternReviewDetails) => {
    if (!currentEmployee) {
      throw new Error("Your employee record could not be found.");
    }

    const mentorEmployeeId = selectedReview?.mentorEmployeeId ?? hrMentor?.id;
    if (!mentorEmployeeId) {
      throw new Error("No active HR/Admin employee is available as the Mentor.");
    }

    const savedReview = selectedReview
      ? await InternWeeklyReviewService.saveInternSections(selectedReview.id, internData)
      : await InternWeeklyReviewService.createReview({
          internEmployeeId: currentEmployee.id,
          mentorEmployeeId,
          reviewDate: internData.reviewDate,
          internData,
        });

    setReviews((current) => {
      const exists = current.some((review) => review.id === savedReview.id);
      return exists
        ? current.map((review) => (review.id === savedReview.id ? savedReview : review))
        : [savedReview, ...current];
    });
    setSelectedReview(savedReview);
    setCreating(false);
    setSaveNotice("Sections 01–04 saved.");
  };

  const saveMentorSections = async (mentorData: MentorReviewDetails) => {
    if (!selectedReview) {
      throw new Error("Select an intern weekly review before saving mentor sections.");
    }
    const savedReview = await InternWeeklyReviewService.saveMentorSections(
      selectedReview.id,
      mentorData,
    );
    setReviews((current) =>
      current.map((review) => (review.id === savedReview.id ? savedReview : review)),
    );
    setSelectedReview(savedReview);
    setSaveNotice("Sections 05–07 saved.");
  };

  const openNewReview = () => {
    setSelectedReview(null);
    setCreating(true);
    setSaveNotice("");
    setPdfError("");
  };

  const openReview = (review: InternWeeklyReview) => {
    setCreating(false);
    setSelectedReview(review);
    setSaveNotice("");
    setPdfError("");
  };

  const closeForm = () => {
    setSelectedReview(null);
    setCreating(false);
    setSaveNotice("");
    setPdfError("");
  };

  const downloadReviewPdf = async () => {
    if (!selectedReview) return;

    setPdfError("");
    setDownloadingPdf(true);
    try {
      const { downloadInternWeeklyReviewPdf } = await import(
        "@/features/intern-weekly-review/intern-weekly-review.pdf"
      );
      await downloadInternWeeklyReviewPdf(selectedReview);
    } catch (error) {
      setPdfError(
        error instanceof Error ? error.message : "Failed to generate the review PDF.",
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-bold text-foreground">Intern Weekly Review</h1>
              <span className="rounded border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-bold text-primary">
                GALACTIC 3D HRMS
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Weekly intern review and progress report.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Image
            src="/images/galactic-logo-white.svg"
            alt="Galactic 3D"
            width={136}
            height={38}
            className="hidden h-9 w-auto object-contain dark:block"
          />
          <Image
            src="/images/galactic-logo.svg"
            alt="Galactic 3D"
            width={136}
            height={38}
            className="block h-9 w-auto object-contain dark:hidden"
          />
          {currentEmployee && (
            <button
              type="button"
              onClick={openNewReview}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-primary-hover sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              New Review
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-border bg-card px-4 py-12 text-center text-sm text-muted-foreground">
          Loading intern weekly reviews...
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-4">
            {(creating || selectedReview) && currentEmployee && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-foreground">
                    {creating ? "New Weekly Review" : "Weekly Review"}
                  </h2>
                  <div className="flex items-center gap-2">
                    {selectedReview && (
                      <button
                        type="button"
                        onClick={() => void downloadReviewPdf()}
                        disabled={downloadingPdf}
                        className="flex items-center gap-2 rounded-md border border-primary/30 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/5 disabled:cursor-wait disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {downloadingPdf ? "Preparing PDF..." : "Download PDF"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={closeForm}
                      className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      Close
                    </button>
                  </div>
                </div>
                {pdfError && (
                  <div
                    className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                    role="alert"
                  >
                    {pdfError}
                  </div>
                )}
                {saveNotice && (
                  <div
                    className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
                    role="status"
                  >
                    {saveNotice}
                  </div>
                )}
                <InternWeeklyReviewForm
                  key={selectedReview?.id ?? "new"}
                  review={selectedReview}
                  currentEmployee={currentEmployee}
                  mentorName={mentorName}
                  canEditIntern={canEditIntern}
                  canEditMentor={canEditMentor}
                  onSaveIntern={saveInternSections}
                  onSaveMentor={saveMentorSections}
                />
              </>
            )}

            {!creating && !selectedReview && (
              <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-card px-6 py-10 text-center">
                <FileText className="h-8 w-8 text-muted-foreground/60" />
                <p className="max-w-md text-sm text-muted-foreground">
                  {isAdmin
                    ? "Create your own review, or select any review to complete Sections 05–07."
                    : "Create your own review. HR/Admin completes Sections 05–07."}
                </p>
              </div>
            )}

            {!currentEmployee && !isAdmin && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                Your employee record could not be found.
              </div>
            )}
          </div>

          <aside className="space-y-3">
            <div className="flex items-center justify-between rounded-t-lg bg-[#171717] px-4 py-3 text-white dark:bg-[#090909]">
              <h2 className="text-sm font-bold">Weekly Reviews</h2>
              <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px]">
                {reviews.length}
              </span>
            </div>
            {canEditMentor && (
              <div className="flex items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                {isAdmin ? "HR/Admin" : "Assigned Mentor"} completes Sections 05–07.
              </div>
            )}
            <div className="space-y-2">
              {reviews.length === 0 ? (
                <div className="rounded-lg border border-border bg-card p-4 text-xs text-muted-foreground">
                  {isAdmin
                    ? "No intern reviews are ready for HR/Admin yet."
                    : "You haven't created a weekly review yet."}
                </div>
              ) : (
                reviews.map((review) => {
                  const isSelected = selectedReview?.id === review.id;
                  return (
                    <button
                      type="button"
                      key={review.id}
                      onClick={() => openReview(review)}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        isSelected
                          ? "border-primary/50 bg-primary/5 shadow-sm"
                          : "border-border bg-card hover:border-primary/30 hover:bg-muted/30"
                      }`}
                    >
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {review.internData.internName || "Intern"}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Week {review.internData.weekNumber || "—"} ·{" "}
                        {review.internData.reviewDate || review.reviewDate}
                      </span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">
                        Mentor: {review.internData.mentorName || "—"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
