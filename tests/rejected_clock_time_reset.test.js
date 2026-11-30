const test = require("node:test");
const assert = require("node:assert");

// Service functions matching AttendanceService
function calculateWorkingHours(mode, loginTime, logoutTime) {
  if (mode === "Leave" || !loginTime || !logoutTime) return null;
  const [inH, inM] = loginTime.split(":").map(Number);
  const [outH, outM] = logoutTime.split(":").map(Number);
  const diffM = (outH * 60 + outM) - (inH * 60 + inM);
  if (diffM <= 0) return null;
  return Number((diffM / 60).toFixed(2));
}

function judgeEmployeeTime(record, target, isApproved, hrName, userRole, rejectionReason) {
  if (userRole !== "ADMIN / HR") {
    throw new Error("Access Denied: Only HR / Admin can judge and approve attendance times.");
  }

  const updated = { ...record };
  if (target === "login" || target === "both") {
    if (isApproved) {
      updated.loginTime = record.submittedLoginTime || "09:00";
      updated.loginApprovalStatus = "APPROVED";
      updated.loginRejectionReason = null;
    } else {
      updated.loginTime = null;
      updated.loginApprovalStatus = "REJECTED";
      updated.loginRejectionReason = rejectionReason || "Login time judged false by HR.";
    }
  }

  if (target === "logout" || target === "both") {
    if (isApproved) {
      updated.logoutTime = record.submittedLogoutTime || "18:00";
      updated.logoutApprovalStatus = "APPROVED";
      updated.logoutRejectionReason = null;
    } else {
      updated.logoutTime = null;
      updated.logoutApprovalStatus = "REJECTED";
      updated.logoutRejectionReason = rejectionReason || "Logout time judged false by HR.";
    }
  }

  const bothApproved = updated.loginApprovalStatus === "APPROVED" && updated.logoutApprovalStatus === "APPROVED";
  updated.hoursWorked = bothApproved ? calculateWorkingHours(updated.mode, updated.loginTime, updated.logoutTime) : null;
  return updated;
}

function resetRejectedTime(record, target, hrAdminName, userRole, correctedTime) {
  if (userRole !== "ADMIN / HR") {
    throw new Error("Access Denied: Only HR / Admin can reset rejected attendance times.");
  }

  const updated = { ...record };

  if (target === "login" || target === "both") {
    if (correctedTime) {
      // HR edits and sets corrected login time directly
      updated.loginTime = correctedTime;
      updated.submittedLoginTime = correctedTime;
      updated.loginApprovalStatus = "APPROVED";
      updated.loginRejectionReason = null;
      updated.loginReviewedBy = hrAdminName;
    } else {
      // HR resets rejected login time to allow employee re-submission
      updated.loginTime = null;
      updated.submittedLoginTime = null;
      updated.loginApprovalStatus = "NOT_SUBMITTED";
      updated.loginRejectionReason = null;
      updated.loginReviewedBy = null;
    }
  }

  if (target === "logout" || target === "both") {
    if (correctedTime) {
      // HR edits and sets corrected logout time directly
      updated.logoutTime = correctedTime;
      updated.submittedLogoutTime = correctedTime;
      updated.logoutApprovalStatus = "APPROVED";
      updated.logoutRejectionReason = null;
      updated.logoutReviewedBy = hrAdminName;
    } else {
      // HR resets rejected logout time to allow employee re-submission
      updated.logoutTime = null;
      updated.submittedLogoutTime = null;
      updated.logoutApprovalStatus = "NOT_SUBMITTED";
      updated.logoutRejectionReason = null;
      updated.logoutReviewedBy = null;
    }
  }

  const bothApproved = updated.loginApprovalStatus === "APPROVED" && updated.logoutApprovalStatus === "APPROVED";
  updated.hoursWorked = bothApproved ? calculateWorkingHours(updated.mode, updated.loginTime, updated.logoutTime) : null;
  return updated;
}

function submitEmployeeTime(record, input, userRole) {
  const isLoginReviewed = record.loginApprovalStatus === "APPROVED" || record.loginApprovalStatus === "REJECTED";
  const isLogoutReviewed = record.logoutApprovalStatus === "APPROVED" || record.logoutApprovalStatus === "REJECTED";

  if (userRole !== "ADMIN / HR") {
    if (isLoginReviewed && input.submitType === "login") {
      throw new Error("Cannot change clock-in (login) time after HR has reviewed and verified it.");
    }
    if (isLogoutReviewed && input.submitType === "logout") {
      throw new Error("Cannot change clock-out (logout) time after HR has reviewed and verified it.");
    }
  }

  return {
    ...record,
    submittedLoginTime: input.submitType === "login" ? input.loginTime : record.submittedLoginTime,
    submittedLogoutTime: input.submitType === "logout" ? input.logoutTime : record.submittedLogoutTime,
    loginApprovalStatus: input.submitType === "login" ? "PENDING" : record.loginApprovalStatus,
    logoutApprovalStatus: input.submitType === "logout" ? "PENDING" : record.logoutApprovalStatus,
  };
}

test("Rejected Clock Time Edit and Reset Test Suite", async (t) => {
  const initialRecord = {
    id: "att-001",
    employeeId: "emp-001",
    empCode: "G3D-EMP-002",
    attendanceDate: "2026-11-23",
    mode: "Office",
    submittedLoginTime: "09:45",
    submittedLogoutTime: "18:00",
    loginTime: null,
    logoutTime: null,
    loginApprovalStatus: "PENDING",
    logoutApprovalStatus: "PENDING",
    hoursWorked: null,
  };

  await t.test("HR rejects login time submission as inaccurate", () => {
    const rejected = judgeEmployeeTime(initialRecord, "login", false, "Dr. Sharma", "ADMIN / HR", "Time mismatch with biometric");
    assert.strictEqual(rejected.loginApprovalStatus, "REJECTED");
    assert.strictEqual(rejected.loginTime, null);
    assert.strictEqual(rejected.loginRejectionReason, "Time mismatch with biometric");
  });

  await t.test("Employee cannot modify rejected clock-in time directly while in REJECTED state", () => {
    const rejectedRecord = {
      ...initialRecord,
      loginApprovalStatus: "REJECTED",
    };

    assert.throws(
      () => submitEmployeeTime(rejectedRecord, { submitType: "login", loginTime: "09:15" }, "EMPLOYEE"),
      /Cannot change clock-in \(login\) time after HR has reviewed/
    );
  });

  await t.test("Resetting of clock time can be done by Admin/HR after being rejected", () => {
    const rejectedRecord = {
      ...initialRecord,
      loginApprovalStatus: "REJECTED",
      loginRejectionReason: "False time",
    };

    const resetRecord = resetRejectedTime(rejectedRecord, "login", "Dr. Sharma", "ADMIN / HR");
    assert.strictEqual(resetRecord.loginApprovalStatus, "NOT_SUBMITTED");
    assert.strictEqual(resetRecord.loginRejectionReason, null);
    assert.strictEqual(resetRecord.submittedLoginTime, null);
    assert.strictEqual(resetRecord.loginTime, null);
  });

  await t.test("Once reset by Admin/HR, employee can successfully submit their new clock time", () => {
    const resetRecord = {
      ...initialRecord,
      loginApprovalStatus: "NOT_SUBMITTED",
      loginRejectionReason: null,
      submittedLoginTime: null,
    };

    const reSubmitted = submitEmployeeTime(resetRecord, { submitType: "login", loginTime: "09:05" }, "EMPLOYEE");
    assert.strictEqual(reSubmitted.submittedLoginTime, "09:05");
    assert.strictEqual(reSubmitted.loginApprovalStatus, "PENDING");
  });

  await t.test("Admin/HR can edit the rejected clock time directly to a corrected time", () => {
    const rejectedRecord = {
      ...initialRecord,
      loginApprovalStatus: "REJECTED",
      submittedLoginTime: "09:45",
      logoutApprovalStatus: "APPROVED",
      logoutTime: "18:00",
      submittedLogoutTime: "18:00",
    };

    // Admin/HR edits the rejected login time directly to "09:00"
    const corrected = resetRejectedTime(rejectedRecord, "login", "Dr. Sharma", "ADMIN / HR", "09:00");
    assert.strictEqual(corrected.loginTime, "09:00");
    assert.strictEqual(corrected.submittedLoginTime, "09:00");
    assert.strictEqual(corrected.loginApprovalStatus, "APPROVED");
    assert.strictEqual(corrected.loginRejectionReason, null);
    // Working hours should now compute accurately (09:00 to 18:00 = 9 hours)
    assert.strictEqual(corrected.hoursWorked, 9);
  });

  await t.test("Non-HR employee cannot perform reset on rejected clock times", () => {
    const rejectedRecord = {
      ...initialRecord,
      loginApprovalStatus: "REJECTED",
    };

    assert.throws(
      () => resetRejectedTime(rejectedRecord, "login", "Rajesh", "EMPLOYEE"),
      /Access Denied: Only HR \/ Admin can reset rejected attendance times/
    );
  });

  await t.test("Rejection highlighting logic: highlighted specifically for the affected employee and hidden from peers", () => {
    const record = {
      id: "att-001",
      employeeId: "emp-001",
      empCode: "G3D-EMP-002",
      loginApprovalStatus: "REJECTED",
      logoutApprovalStatus: "APPROVED",
      submittedLoginTime: "09:45",
      loginRejectionReason: "Inaccurate morning punch",
    };

    // Helper simulating table rendering logic
    function getTableRowPresentation(record, currentUserId, currentUserRole) {
      const canEdit = currentUserRole === "ADMIN / HR";
      const isMyRow = currentUserId && record.employeeId === currentUserId;
      const isLoginRejected = record.loginApprovalStatus === "REJECTED";
      const isLogoutRejected = record.logoutApprovalStatus === "REJECTED";
      const isMyRejected = isMyRow && (isLoginRejected || isLogoutRejected);

      return {
        isHighlightedRed: isMyRejected,
        dateBadge: isMyRejected ? "Rejected" : isMyRow ? "You" : null,
        loginCell: canEdit
          ? (isLoginRejected ? "HR_EDIT_AND_RESET" : "NORMAL")
          : isMyRow
          ? (isLoginRejected ? "EMPLOYEE_REJECTED_BADGE" : "INPUT_OR_VALUE")
          : (record.loginTime || record.submittedLoginTime || "-"),
        hoursWorkedCell: isMyRow && (isLoginRejected || isLogoutRejected)
          ? "Login Rejected"
          : "Standard",
      };
    }

    // 1. For the employee whose attendance was rejected:
    const employeeView = getTableRowPresentation(record, "emp-001", "EMPLOYEE");
    assert.strictEqual(employeeView.isHighlightedRed, true, "Row must be highlighted red for the employee");
    assert.strictEqual(employeeView.dateBadge, "Rejected", "Date column shows prominent Rejected badge");
    assert.strictEqual(employeeView.loginCell, "EMPLOYEE_REJECTED_BADGE", "Login cell displays highlighted Rejected badge");
    assert.strictEqual(employeeView.hoursWorkedCell, "Login Rejected", "Hours worked displays explicit rejection state");

    // 2. For a peer employee:
    const peerView = getTableRowPresentation(record, "emp-002", "EMPLOYEE");
    assert.strictEqual(peerView.isHighlightedRed, false, "Row must NOT be highlighted for peers");
    assert.strictEqual(peerView.dateBadge, null, "Date badge must not be shown to peers");
    assert.strictEqual(peerView.loginCell, "09:45", "Peer sees only clean read-only value");
    assert.strictEqual(peerView.hoursWorkedCell, "Standard", "Peer does not see rejection warning in hours cell");

    // 3. For HR / Admin:
    const hrView = getTableRowPresentation(record, "hr-001", "ADMIN / HR");
    assert.strictEqual(hrView.loginCell, "HR_EDIT_AND_RESET", "HR sees verification edit and reset controls");
  });
});
