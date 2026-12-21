import { jsPDF } from "jspdf";
import { AttendanceDay, InternWeeklyReview } from "./intern-weekly-review.types";

const PAGE_MARGIN = 14;
const FOOTER_SPACE = 12;
const BODY_LINE_HEIGHT = 4;
const TABLE_LINE_HEIGHT = 4;

function getLogoDataUrl(): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 834;
        canvas.height = 260;
        const context = canvas.getContext("2d");
        if (!context) {
          throw new Error("Unable to prepare the Galactic 3D logo for PDF export.");
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      } catch (error) {
        reject(
          error instanceof Error
            ? error
            : new Error("Unable to prepare the Galactic 3D logo for PDF export."),
        );
      }
    };
    image.onerror = () => reject(new Error("Unable to load the Galactic 3D logo."));
    image.src = "/images/galactic-logo.svg";
  });
}

function cleanFileName(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function downloadInternWeeklyReviewPdf(
  review: InternWeeklyReview,
): Promise<void> {
  const doc = new jsPDF({ format: "a4", unit: "mm", compress: true });
  const logoDataUrl = await getLogoDataUrl();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;
  const bottomLimit = pageHeight - PAGE_MARGIN - FOOTER_SPACE;
  let y = 0;

  doc.setProperties({
    title: `Intern Weekly Review - ${review.internData.internName || "Intern"}`,
    subject: "Weekly intern review and progress report",
    author: "Galactic 3D HRMS",
  });

  const drawRunningHeader = () => {
    y = 20;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(35, 35, 35);
    doc.text("GALACTIC 3D HRMS - INTERN WEEKLY REVIEW", PAGE_MARGIN, 12);
    doc.setDrawColor(220, 0, 0);
    doc.setLineWidth(0.4);
    doc.line(PAGE_MARGIN, 15, pageWidth - PAGE_MARGIN, 15);
  };

  const ensureSpace = (height: number) => {
    if (y + height > bottomLimit) {
      doc.addPage();
      drawRunningHeader();
    }
  };

  doc.addImage(logoDataUrl, "PNG", PAGE_MARGIN, 8, 30, 9.36);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(75, 75, 75);
  doc.text("HUMAN RESOURCES MANAGEMENT SYSTEM", PAGE_MARGIN + 34, 14);
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 24);
  doc.text("Intern Weekly Review", PAGE_MARGIN, 27);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(95, 95, 95);
  doc.text("Weekly intern review and progress report.", PAGE_MARGIN, 32);
  doc.setDrawColor(220, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(PAGE_MARGIN, 36, pageWidth - PAGE_MARGIN, 36);
  y = 42;

  const valueOrDash = (value: string | null | undefined) => value?.trim() || "—";

  const drawSection = (number: string, title: string) => {
    ensureSpace(11);
    doc.setFillColor(23, 23, 23);
    doc.rect(PAGE_MARGIN, y, contentWidth, 7.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(255, 80, 80);
    doc.text(number, PAGE_MARGIN + 3, y + 5.2);
    doc.setTextColor(255, 255, 255);
    doc.text(title, PAGE_MARGIN + 15, y + 5.2);
    y += 10;
  };

  const drawFields = (fields: { label: string; value: string }[]) => {
    const gap = 3;
    const cellWidth = (contentWidth - gap) / 2;
    for (let index = 0; index < fields.length; index += 2) {
      const row = fields.slice(index, index + 2);
      const cellLines = row.map((field) =>
        doc.splitTextToSize(valueOrDash(field.value), cellWidth - 5),
      );
      const rowHeight = Math.max(
        12,
        ...cellLines.map((lines) => 8 + lines.length * BODY_LINE_HEIGHT),
      );
      ensureSpace(rowHeight + 2);

      row.forEach((field, cellIndex) => {
        const x = PAGE_MARGIN + cellIndex * (cellWidth + gap);
        doc.setDrawColor(210, 210, 210);
        doc.setFillColor(255, 255, 255);
        doc.rect(x, y, cellWidth, rowHeight, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(100, 100, 100);
        doc.text(field.label, x + 2.5, y + 3.5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 30, 30);
        doc.text(cellLines[cellIndex], x + 2.5, y + 7.5);
      });
      y += rowHeight + 2;
    }
  };

  const drawTextField = (label: string, value: string) => {
    const lines = doc.splitTextToSize(valueOrDash(value), contentWidth - 6);
    let offset = 0;

    while (offset < lines.length) {
      ensureSpace(14);
      const availableLines = Math.max(
        1,
        Math.floor((bottomLimit - y - 9) / BODY_LINE_HEIGHT),
      );
      const chunk = lines.slice(offset, offset + availableLines);
      const blockHeight = 8 + chunk.length * BODY_LINE_HEIGHT;

      doc.setDrawColor(210, 210, 210);
      doc.setFillColor(255, 255, 255);
      doc.rect(PAGE_MARGIN, y, contentWidth, blockHeight, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(100, 100, 100);
      doc.text(label, PAGE_MARGIN + 3, y + 3.5);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(30, 30, 30);
      doc.text(chunk, PAGE_MARGIN + 3, y + 7.5);
      y += blockHeight + 2;
      offset += chunk.length;

      if (offset < lines.length) {
        doc.addPage();
        drawRunningHeader();
      }
    }
  };

  const drawTable = (
    headers: string[],
    rows: string[][],
    proportions: number[],
  ) => {
    const columnWidths = proportions.map((proportion) => contentWidth * proportion);
    const drawHeader = () => {
      const headerLines = headers.map((header, index) =>
        doc.splitTextToSize(header, columnWidths[index] - 4),
      );
      const headerHeight = Math.max(
        9,
        ...headerLines.map((lines) => 4 + lines.length * TABLE_LINE_HEIGHT),
      );
      ensureSpace(headerHeight);
      let x = PAGE_MARGIN;
      headerLines.forEach((lines, index) => {
        doc.setDrawColor(195, 195, 195);
        doc.setFillColor(242, 242, 242);
        doc.rect(x, y, columnWidths[index], headerHeight, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(55, 55, 55);
        doc.text(lines, x + 2, y + 5);
        x += columnWidths[index];
      });
      y += headerHeight;
    };

    drawHeader();
    rows.forEach((row) => {
      const cellLines = row.map((value, index) =>
        doc.splitTextToSize(valueOrDash(value), columnWidths[index] - 4),
      );
      const rowLineCount = Math.max(...cellLines.map((lines) => lines.length));
      let offset = 0;

      while (offset < rowLineCount) {
        if (y + 8 > bottomLimit) {
          doc.addPage();
          drawRunningHeader();
          drawHeader();
        }

        const availableLines = Math.max(
          1,
          Math.floor((bottomLimit - y - 4) / TABLE_LINE_HEIGHT),
        );
        const lineCount = Math.min(rowLineCount - offset, availableLines);
        const rowHeight = Math.max(8, lineCount * TABLE_LINE_HEIGHT + 4);
        let x = PAGE_MARGIN;

        cellLines.forEach((lines, index) => {
          doc.setDrawColor(210, 210, 210);
          doc.setFillColor(255, 255, 255);
          doc.rect(x, y, columnWidths[index], rowHeight, "FD");
          const textLines = lines.slice(offset, offset + lineCount);
          if (textLines.length) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.setTextColor(30, 30, 30);
            doc.text(textLines, x + 2, y + 5);
          }
          x += columnWidths[index];
        });

        y += rowHeight;
        offset += lineCount;
      }
    });

    y += 3;
  };

  const intern = review.internData;
  const mentor = review.mentorData;
  const days: AttendanceDay[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

  drawSection("01", "Review Details");
  drawFields([
    { label: "Intern Name", value: intern.internName },
    { label: "Role", value: intern.role },
    { label: "Mentor", value: intern.mentorName },
    { label: "Review Date (Thursday)", value: intern.reviewDate || review.reviewDate },
    { label: "Week Number", value: intern.weekNumber },
    { label: "Week Start Date", value: intern.weekStartDate },
    { label: "Week End Date", value: intern.weekEndDate },
    { label: "Mode", value: intern.mode },
    { label: "Weekly Summary Posted in #taskongoin", value: intern.weeklySummaryPosted },
  ]);
  drawTextField("Reason", intern.rescheduledReason);

  drawSection("02", "Attendance This Week");
  drawTable(
    ["Day", "Office / WFH / Leave"],
    days.map((day) => [day, intern.attendance[day]]),
    [0.35, 0.65],
  );
  drawFields([{ label: "Leaves Taken This Month", value: intern.leavesTakenThisMonth }]);

  drawSection("03", "Work Completed This Week");
  drawTable(
    ["Serial Number", "Task", "Status", "Work to Show (File / Link)"],
    intern.workCompleted.map((row, index) => [
      String(index + 1),
      row.task,
      row.status,
      row.workToShow,
    ]),
    [0.12, 0.32, 0.18, 0.38],
  );

  drawSection("04", "Challenges and Help Needed");
  drawTextField("Challenges and Assistance Required", intern.challengesAndHelpNeeded);

  drawSection("05", "Mentor Feedback");
  drawTextField("What Went Well", mentor.whatWentWell);
  drawTextField("To Improve", mentor.toImprove);
  drawFields([{ label: "Optional Weekly Rating", value: mentor.weeklyRating }]);

  drawSection("06", "Plan for Next Week");
  drawTable(
    ["Serial Number", "Task", "Deadline"],
    mentor.planNextWeek.map((row, index) => [String(index + 1), row.task, row.deadline]),
    [0.12, 0.58, 0.3],
  );

  drawSection("07", "Sign-Off");
  drawFields([
    { label: "Intern - Name", value: mentor.internSignOffName },
    { label: "Intern - Signature", value: mentor.internSignature },
    { label: "Intern - Date", value: mentor.internSignOffDate },
    { label: "Mentor - Name", value: mentor.mentorSignOffName },
    { label: "Mentor - Signature", value: mentor.mentorSignature },
    { label: "Mentor - Date", value: mentor.mentorSignOffDate },
    {
      label: "College Weekly Attendance / Progress Report Signed",
      value: mentor.collegeReportSigned,
    },
  ]);

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(215, 215, 215);
    doc.setLineWidth(0.3);
    doc.line(PAGE_MARGIN, pageHeight - 10, pageWidth - PAGE_MARGIN, pageHeight - 10);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(110, 110, 110);
    doc.text(
      `Page ${page} of ${pageCount}`,
      pageWidth - PAGE_MARGIN,
      pageHeight - 5,
      { align: "right" },
    );
  }

  const internName = cleanFileName(intern.internName) || "Intern";
  const week = cleanFileName(intern.weekNumber) || "Review";
  const reviewDate = cleanFileName(intern.reviewDate || review.reviewDate) || "Undated";
  doc.save(`Intern-Weekly-Review-${internName}-Week-${week}-${reviewDate}.pdf`);
}
