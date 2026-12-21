"use client";

import * as React from "react";
import {
  AttendanceDay,
  AttendanceValue,
  InternReviewDetails,
  InternWeeklyReview,
  MentorReviewDetails,
  createEmptyInternReviewDetails,
  createEmptyMentorReviewDetails,
} from "@/features/intern-weekly-review/intern-weekly-review.types";
import { Employee } from "@/features/employees/employee.types";

const fieldClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-muted/50";
const labelClass = "mb-1.5 block text-xs font-semibold text-foreground";
const days: AttendanceDay[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function SectionHeading({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3 bg-[#171717] px-4 py-2.5 text-white dark:bg-[#090909]">
      <span className="font-mono text-xs font-bold tracking-widest text-red-400">{number}</span>
      <h3 className="text-sm font-bold tracking-wide">{title}</h3>
    </div>
  );
}

function ReviewSection({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card">
      <SectionHeading number={number} title={title} />
      <div className="space-y-4 p-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}

interface InternWeeklyReviewFormProps {
  review: InternWeeklyReview | null;
  currentEmployee: Employee;
  mentorName: string;
  canEditIntern: boolean;
  canEditMentor: boolean;
  onSaveIntern: (internData: InternReviewDetails) => Promise<void>;
  onSaveMentor: (mentorData: MentorReviewDetails) => Promise<void>;
}

export function InternWeeklyReviewForm({
  review,
  currentEmployee,
  mentorName,
  canEditIntern,
  canEditMentor,
  onSaveIntern,
  onSaveMentor,
}: InternWeeklyReviewFormProps) {
  const [internData, setInternData] = React.useState<InternReviewDetails>(
    () => {
      const details =
        review?.internData ??
        createEmptyInternReviewDetails(currentEmployee.fullName, currentEmployee.designation);
      return { ...details, mentorName: details.mentorName || mentorName };
    },
  );
  const [mentorData, setMentorData] = React.useState<MentorReviewDetails>(() => {
    const defaults = createEmptyMentorReviewDetails();
    const details = { ...defaults, ...review?.mentorData };
    return {
      ...details,
      planNextWeek:
        details.planNextWeek?.length === 3 ? details.planNextWeek : defaults.planNextWeek,
      internSignOffName: details.internSignOffName || review?.internData.internName || "",
      mentorSignOffName: details.mentorSignOffName || currentEmployee.fullName,
    };
  });
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");

  const updateIntern = <K extends keyof InternReviewDetails>(
    key: K,
    value: InternReviewDetails[K],
  ) => {
    setInternData((current) => ({ ...current, [key]: value }));
  };

  const updateMentor = <K extends keyof MentorReviewDetails>(
    key: K,
    value: MentorReviewDetails[K],
  ) => {
    setMentorData((current) => ({ ...current, [key]: value }));
  };

  const handleSaveIntern = async () => {
    setSaveError("");

    const reviewDate = review?.reviewDate ?? internData.reviewDate;
    if (!reviewDate || new Date(`${reviewDate}T00:00:00`).getDay() !== 4) {
      setSaveError("Review Date must be a Thursday.");
      return;
    }

    const assignedMentorName = review?.internData.mentorName || mentorName;
    if (!assignedMentorName) {
      setSaveError("No active HR/Admin employee is available as the Mentor.");
      return;
    }

    if (
      internData.weekStartDate &&
      internData.weekEndDate &&
      internData.weekEndDate < internData.weekStartDate
    ) {
      setSaveError("The end date cannot be before the start date.");
      return;
    }

    setSaving(true);
    try {
      await onSaveIntern(
        {
          ...internData,
          reviewDate,
          mentorName: assignedMentorName,
        },
      );
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save Sections 01–04.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMentor = async () => {
    setSaveError("");
    setSaving(true);
    try {
      await onSaveMentor(mentorData);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save Sections 05–07.",
      );
    } finally {
      setSaving(false);
    }
  };

  const updateWorkRow = (
    index: number,
    key: keyof InternReviewDetails["workCompleted"][number],
    value: string,
  ) => {
    setInternData((current) => ({
      ...current,
      workCompleted: current.workCompleted.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const updateNextWeekRow = (
    index: number,
    key: keyof MentorReviewDetails["planNextWeek"][number],
    value: string,
  ) => {
    setMentorData((current) => ({
      ...current,
      planNextWeek: current.planNextWeek.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  return (
    <div className="space-y-5">
      <ReviewSection number="01" title="Review Details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Intern Name">
            <input
              className={fieldClass}
              value={internData.internName}
              onChange={(event) => updateIntern("internName", event.target.value)}
              disabled={!canEditIntern}
            />
          </Field>
          <Field label="Role">
            <input
              className={fieldClass}
              value={internData.role}
              onChange={(event) => updateIntern("role", event.target.value)}
              disabled={!canEditIntern}
            />
          </Field>
          <Field label="Mentor">
            <input
              className={fieldClass}
              value={internData.mentorName || mentorName || "HR/Admin"}
              readOnly
            />
          </Field>
          <Field label="Review Date (Thursday)">
            <input
              className={fieldClass}
              type="date"
              value={internData.reviewDate}
              onChange={(event) => updateIntern("reviewDate", event.target.value)}
              disabled={!canEditIntern || !!review}
            />
          </Field>
          <Field label="Week Number">
            <input
              className={fieldClass}
              type="number"
              min="1"
              value={internData.weekNumber}
              onChange={(event) => updateIntern("weekNumber", event.target.value)}
              disabled={!canEditIntern}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Week Start Date">
              <input
                className={fieldClass}
                type="date"
                value={internData.weekStartDate}
                onChange={(event) => updateIntern("weekStartDate", event.target.value)}
                disabled={!canEditIntern}
              />
            </Field>
            <Field label="Week End Date">
              <input
                className={fieldClass}
                type="date"
                value={internData.weekEndDate}
                onChange={(event) => updateIntern("weekEndDate", event.target.value)}
                disabled={!canEditIntern}
              />
            </Field>
          </div>
          <Field label="Mode">
            <select
              className={fieldClass}
              value={internData.mode}
              onChange={(event) =>
                updateIntern("mode", event.target.value as InternReviewDetails["mode"])
              }
              disabled={!canEditIntern}
            >
              <option value="">Select Mode</option>
              <option value="Office">Office</option>
              <option value="Rescheduled">Rescheduled</option>
            </select>
          </Field>
          {internData.mode === "Rescheduled" && (
            <Field label="Reason">
              <input
                className={fieldClass}
                value={internData.rescheduledReason}
                onChange={(event) => updateIntern("rescheduledReason", event.target.value)}
                disabled={!canEditIntern}
              />
            </Field>
          )}
          <Field label="Weekly Summary Posted in #taskongoin">
            <select
              className={fieldClass}
              value={internData.weeklySummaryPosted}
              onChange={(event) =>
                updateIntern(
                  "weeklySummaryPosted",
                  event.target.value as InternReviewDetails["weeklySummaryPosted"],
                )
              }
              disabled={!canEditIntern}
            >
              <option value="">Select</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </Field>
        </div>
      </ReviewSection>

      <ReviewSection number="02" title="Attendance This Week">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-muted/60 text-xs text-muted-foreground">
                <th className="border border-border px-3 py-2 font-semibold">Day</th>
                <th className="border border-border px-3 py-2 font-semibold">
                  Office / WFH / Leave
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day}>
                  <th className="border border-border px-3 py-2 font-medium">{day}</th>
                  <td className="border border-border px-3 py-2">
                    <select
                      className={fieldClass}
                      value={internData.attendance[day]}
                      onChange={(event) =>
                        updateIntern("attendance", {
                          ...internData.attendance,
                          [day]: event.target.value as AttendanceValue,
                        })
                      }
                      disabled={!canEditIntern}
                      aria-label={`${day} attendance`}
                    >
                      <option value="">Select</option>
                      <option value="Office">Office</option>
                      <option value="WFH">WFH</option>
                      <option value="Leave">Leave</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="max-w-xs">
          <Field label="Leaves Taken This Month">
            <select
              className={fieldClass}
              value={internData.leavesTakenThisMonth}
              onChange={(event) =>
                updateIntern(
                  "leavesTakenThisMonth",
                  event.target.value as InternReviewDetails["leavesTakenThisMonth"],
                )
              }
              disabled={!canEditIntern}
            >
              <option value="">Select</option>
              <option value="0">0</option>
              <option value="1">1</option>
              <option value="2">2</option>
            </select>
          </Field>
        </div>
      </ReviewSection>

      <ReviewSection number="03" title="Work Completed This Week">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-muted/60 text-xs text-muted-foreground">
                <th className="w-24 border border-border px-3 py-2 font-semibold">
                  Serial Number
                </th>
                <th className="border border-border px-3 py-2 font-semibold">Task</th>
                <th className="w-40 border border-border px-3 py-2 font-semibold">Status</th>
                <th className="border border-border px-3 py-2 font-semibold">
                  Work to Show (File / Link)
                </th>
              </tr>
            </thead>
            <tbody>
              {internData.workCompleted.map((row, index) => (
                <tr key={index}>
                  <td className="border border-border px-3 py-2 text-center font-mono">
                    {index + 1}
                  </td>
                  <td className="border border-border p-2">
                    <input
                      className={fieldClass}
                      value={row.task}
                      onChange={(event) => updateWorkRow(index, "task", event.target.value)}
                      disabled={!canEditIntern}
                      aria-label={`Completed task ${index + 1}`}
                    />
                  </td>
                  <td className="border border-border p-2">
                    <input
                      className={fieldClass}
                      value={row.status}
                      onChange={(event) => updateWorkRow(index, "status", event.target.value)}
                      disabled={!canEditIntern}
                      aria-label={`Completed task ${index + 1} status`}
                    />
                  </td>
                  <td className="border border-border p-2">
                    <input
                      className={fieldClass}
                      value={row.workToShow}
                      onChange={(event) =>
                        updateWorkRow(index, "workToShow", event.target.value)
                      }
                      disabled={!canEditIntern}
                      aria-label={`Completed task ${index + 1} file or link`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReviewSection>

      <ReviewSection number="04" title="Challenges and Help Needed">
        <Field label="Challenges and Assistance Required">
          <textarea
            className={`${fieldClass} min-h-28 resize-y`}
            value={internData.challengesAndHelpNeeded}
            onChange={(event) =>
              updateIntern("challengesAndHelpNeeded", event.target.value)
            }
            disabled={!canEditIntern}
          />
        </Field>
      </ReviewSection>

      <ReviewSection number="05" title="Mentor Feedback">
        <Field label="What Went Well">
          <textarea
            className={`${fieldClass} min-h-24 resize-y`}
            value={mentorData.whatWentWell}
            onChange={(event) => updateMentor("whatWentWell", event.target.value)}
            disabled={!canEditMentor}
          />
        </Field>
        <Field label="To Improve">
          <textarea
            className={`${fieldClass} min-h-24 resize-y`}
            value={mentorData.toImprove}
            onChange={(event) => updateMentor("toImprove", event.target.value)}
            disabled={!canEditMentor}
          />
        </Field>
        <div className="max-w-xs">
          <Field label="Optional Weekly Rating">
            <select
              className={fieldClass}
              value={mentorData.weeklyRating}
              onChange={(event) =>
                updateMentor(
                  "weeklyRating",
                  event.target.value as MentorReviewDetails["weeklyRating"],
                )
              }
              disabled={!canEditMentor}
            >
              <option value="">Select Rating</option>
              <option value="Excellent">Excellent</option>
              <option value="Good">Good</option>
              <option value="Needs Improvement">Needs Improvement</option>
            </select>
          </Field>
        </div>
      </ReviewSection>

      <ReviewSection number="06" title="Plan for Next Week">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-muted/60 text-xs text-muted-foreground">
                <th className="w-24 border border-border px-3 py-2 font-semibold">
                  Serial Number
                </th>
                <th className="border border-border px-3 py-2 font-semibold">Task</th>
                <th className="w-48 border border-border px-3 py-2 font-semibold">Deadline</th>
              </tr>
            </thead>
            <tbody>
              {mentorData.planNextWeek.map((row, index) => (
                <tr key={index}>
                  <td className="border border-border px-3 py-2 text-center font-mono">
                    {index + 1}
                  </td>
                  <td className="border border-border p-2">
                    <input
                      className={fieldClass}
                      value={row.task}
                      onChange={(event) =>
                        updateNextWeekRow(index, "task", event.target.value)
                      }
                      disabled={!canEditMentor}
                      aria-label={`Next week task ${index + 1}`}
                    />
                  </td>
                  <td className="border border-border p-2">
                    <input
                      className={fieldClass}
                      type="date"
                      value={row.deadline}
                      onChange={(event) =>
                        updateNextWeekRow(index, "deadline", event.target.value)
                      }
                      disabled={!canEditMentor}
                      aria-label={`Next week task ${index + 1} deadline`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ReviewSection>

      <ReviewSection number="07" title="Sign-Off">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-md border border-border p-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Intern
            </h4>
            <Field label="Name">
              <input
                className={fieldClass}
                value={mentorData.internSignOffName}
                onChange={(event) => updateMentor("internSignOffName", event.target.value)}
                disabled={!canEditMentor}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Signature">
                <input
                  className={fieldClass}
                  value={mentorData.internSignature}
                  onChange={(event) => updateMentor("internSignature", event.target.value)}
                  disabled={!canEditMentor}
                />
              </Field>
              <Field label="Date">
                <input
                  className={fieldClass}
                  type="date"
                  value={mentorData.internSignOffDate}
                  onChange={(event) =>
                    updateMentor("internSignOffDate", event.target.value)
                  }
                  disabled={!canEditMentor}
                />
              </Field>
            </div>
          </div>
          <div className="space-y-3 rounded-md border border-border p-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Mentor
            </h4>
            <Field label="Name">
              <input
                className={fieldClass}
                value={mentorData.mentorSignOffName}
                onChange={(event) => updateMentor("mentorSignOffName", event.target.value)}
                disabled={!canEditMentor}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Signature">
                <input
                  className={fieldClass}
                  value={mentorData.mentorSignature}
                  onChange={(event) => updateMentor("mentorSignature", event.target.value)}
                  disabled={!canEditMentor}
                />
              </Field>
              <Field label="Date">
                <input
                  className={fieldClass}
                  type="date"
                  value={mentorData.mentorSignOffDate}
                  onChange={(event) =>
                    updateMentor("mentorSignOffDate", event.target.value)
                  }
                  disabled={!canEditMentor}
                />
              </Field>
            </div>
          </div>
        </div>
        <Field label="College Weekly Attendance / Progress Report Signed">
          <select
            className={fieldClass}
            value={mentorData.collegeReportSigned}
            onChange={(event) =>
              updateMentor(
                "collegeReportSigned",
                event.target.value as MentorReviewDetails["collegeReportSigned"],
              )
            }
            disabled={!canEditMentor}
          >
            <option value="">Select</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
            <option value="Not Applicable">Not Applicable</option>
          </select>
        </Field>
      </ReviewSection>

      {saveError && (
        <div
          className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {saveError}
        </div>
      )}

      {(canEditIntern || canEditMentor) && (
        <div className="flex flex-wrap justify-end gap-3 pb-2">
          {canEditIntern && (
            <button
              type="button"
              onClick={handleSaveIntern}
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Sections 01–04"}
            </button>
          )}
          {canEditMentor && (
            <button
              type="button"
              onClick={handleSaveMentor}
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Sections 05–07"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
