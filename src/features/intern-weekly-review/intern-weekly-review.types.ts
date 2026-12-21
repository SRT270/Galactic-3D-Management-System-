export type AttendanceDay = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";
export type AttendanceValue = "" | "Office" | "WFH" | "Leave";
export type ReviewMode = "" | "Office" | "Rescheduled";
export type WeeklyRating = "" | "Excellent" | "Good" | "Needs Improvement";
export type CollegeReportStatus = "" | "Yes" | "No" | "Not Applicable";

export interface CompletedWorkRow {
  task: string;
  status: string;
  workToShow: string;
}

export interface NextWeekTaskRow {
  task: string;
  deadline: string;
}

export interface InternReviewDetails {
  internName: string;
  role: string;
  mentorName: string;
  reviewDate: string;
  weekNumber: string;
  weekStartDate: string;
  weekEndDate: string;
  mode: ReviewMode;
  rescheduledReason: string;
  weeklySummaryPosted: "" | "Yes" | "No";
  attendance: Record<AttendanceDay, AttendanceValue>;
  leavesTakenThisMonth: "" | "0" | "1" | "2";
  workCompleted: CompletedWorkRow[];
  challengesAndHelpNeeded: string;
}

export interface MentorReviewDetails {
  whatWentWell: string;
  toImprove: string;
  weeklyRating: WeeklyRating;
  planNextWeek: NextWeekTaskRow[];
  internSignOffName: string;
  internSignature: string;
  internSignOffDate: string;
  mentorSignOffName: string;
  mentorSignature: string;
  mentorSignOffDate: string;
  collegeReportSigned: CollegeReportStatus;
}

export interface InternWeeklyReview {
  id: string;
  internEmployeeId: string;
  mentorEmployeeId: string;
  reviewDate: string;
  internData: InternReviewDetails;
  mentorData: MentorReviewDetails;
  createdAt: string;
  updatedAt: string;
}

export function createEmptyInternReviewDetails(
  internName = "",
  role = "",
): InternReviewDetails {
  return {
    internName,
    role,
    mentorName: "",
    reviewDate: "",
    weekNumber: "",
    weekStartDate: "",
    weekEndDate: "",
    mode: "",
    rescheduledReason: "",
    weeklySummaryPosted: "",
    attendance: {
      Monday: "",
      Tuesday: "",
      Wednesday: "",
      Thursday: "",
      Friday: "",
    },
    leavesTakenThisMonth: "",
    workCompleted: Array.from({ length: 3 }, () => ({
      task: "",
      status: "",
      workToShow: "",
    })),
    challengesAndHelpNeeded: "",
  };
}

export function createEmptyMentorReviewDetails(): MentorReviewDetails {
  return {
    whatWentWell: "",
    toImprove: "",
    weeklyRating: "",
    planNextWeek: Array.from({ length: 3 }, () => ({
      task: "",
      deadline: "",
    })),
    internSignOffName: "",
    internSignature: "",
    internSignOffDate: "",
    mentorSignOffName: "",
    mentorSignature: "",
    mentorSignOffDate: "",
    collegeReportSigned: "",
  };
}
