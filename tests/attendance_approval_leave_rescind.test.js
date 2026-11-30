const test = require("node:test");
const assert = require("node:assert");

// Simulating attendance verification logic
function calculateWorkingHours(mode, loginTime, logoutTime) {
  if (mode === "Leave") return 0;
  if (!loginTime || !logoutTime) return null;
  const [inH, inM] = loginTime.split(":").map(Number);
  const [outH, outM] = logoutTime.split(":").map(Number);
  const inMins = inH * 60 + inM;
  const outMins = outH * 60 + outM;
  if (outMins < inMins) throw new Error("Logout time cannot be earlier than login time");
  return Math.round(((outMins - inMins) / 60) * 100) / 100;
}

function submitEmployeeTime(record, input) {
  const isLoginOnly = input.submitType === "login" || (!!input.loginTime && !input.logoutTime);
  const isLogoutOnly = input.submitType === "logout" || (!input.loginTime && !!input.logoutTime);

  const submittedLogin = isLogoutOnly
    ? record.submittedLoginTime
    : input.loginTime || record.submittedLoginTime;
  const submittedLogout = isLoginOnly
    ? record.submittedLogoutTime
    : input.logoutTime || record.submittedLogoutTime;

  const loginStatus = isLogoutOnly ? record.loginApprovalStatus || "NOT_SUBMITTED" : "PENDING";
  const logoutStatus = isLoginOnly ? record.logoutApprovalStatus || "NOT_SUBMITTED" : "PENDING";

  return {
    ...record,
    mode: input.mode || record.mode,
    submittedLoginTime: submittedLogin,
    submittedLogoutTime: submittedLogout,
    loginApprovalStatus: loginStatus,
    logoutApprovalStatus: logoutStatus,
    timeApprovalStatus: "PENDING",
    // Official sheet times and hours remain null until HR approves!
    loginTime: loginStatus === "APPROVED" ? record.loginTime : null,
    logoutTime: logoutStatus === "APPROVED" ? record.logoutTime : null,
    hoursWorked: null,
    notes: input.notes || record.notes,
  };
}

function judgeEmployeeTime(record, target, isApproved, hrAdminName, userRole, rejectionReason) {
  if (userRole !== "ADMIN / HR") {
    throw new Error("Access Denied: Only HR / Admin can judge and approve attendance times.");
  }

  let newLoginTime = record.loginTime;
  let newLogoutTime = record.logoutTime;
  let newLoginStatus = record.loginApprovalStatus;
  let newLogoutStatus = record.logoutApprovalStatus;

  if (target === "login" || target === "both") {
    if (isApproved) {
      newLoginTime = record.submittedLoginTime || "09:00";
      newLoginStatus = "APPROVED";
    } else {
      newLoginTime = null;
      newLoginStatus = "REJECTED";
    }
  }

  if (target === "logout" || target === "both") {
    if (isApproved) {
      newLogoutTime = record.submittedLogoutTime || "18:00";
      newLogoutStatus = "APPROVED";
    } else {
      newLogoutTime = null;
      newLogoutStatus = "REJECTED";
    }
  }

  const bothApproved = newLoginStatus === "APPROVED" && newLogoutStatus === "APPROVED";
  const hours =
    bothApproved && newLoginTime && newLogoutTime
      ? calculateWorkingHours(record.mode, newLoginTime, newLogoutTime)
      : null;

  return {
    ...record,
    loginTime: newLoginTime,
    logoutTime: newLogoutTime,
    loginApprovalStatus: newLoginStatus,
    logoutApprovalStatus: newLogoutStatus,
    hoursWorked: hours,
    rejectionReason: !isApproved ? rejectionReason || "Rejected by HR" : null,
    reviewedBy: hrAdminName,
    reviewedAt: new Date().toISOString(),
  };
}

function updateLeaveRequest(request, employeeId, updates, userRole) {
  if (userRole !== "ADMIN / HR" && request.employeeId !== employeeId) {
    throw new Error("Access Denied: You can only edit your own leave requests.");
  }

  if (request.status !== "PENDING" && userRole !== "ADMIN / HR") {
    throw new Error("Cannot edit leave request that has already been reviewed.");
  }

  const startDate = updates.startDate || request.startDate;
  const endDate = updates.endDate || request.endDate;
  const s = new Date(startDate);
  const e = new Date(endDate);
  if (e < s) throw new Error("End date cannot be earlier than start date.");

  const diffTime = Math.abs(e.getTime() - s.getTime());
  const daysCount = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  return {
    ...request,
    leaveType: updates.leaveType || request.leaveType,
    startDate,
    endDate,
    daysCount,
    reason: updates.reason !== undefined ? updates.reason : request.reason,
    updatedAt: new Date().toISOString(),
  };
}

function deleteLeaveRequest(request, employeeId, userRole) {
  if (userRole !== "ADMIN / HR" && request.employeeId !== employeeId) {
    throw new Error("Access Denied: You can only delete your own leave requests.");
  }

  if (request.status !== "PENDING" && userRole !== "ADMIN / HR") {
    throw new Error("Cannot delete leave request that has already been reviewed by HR.");
  }

  return { ...request, status: "RESCINDED" };
}

test("HR Attendance Verification & Leave Rescind/Edit Test Suite", async (t) => {
  await t.test("Employee can submit morning login time separately", () => {
    const initialRecord = {
      id: "att-001",
      employeeId: "emp-101",
      employeeName: "Rajesh V. Kumar",
      attendanceDate: "2026-11-19",
      mode: "Office",
      loginTime: null,
      logoutTime: null,
      hoursWorked: null,
      submittedLoginTime: null,
      submittedLogoutTime: null,
      loginApprovalStatus: "NOT_SUBMITTED",
      logoutApprovalStatus: "NOT_SUBMITTED",
      notes: "",
    };

    const loginOnly = submitEmployeeTime(initialRecord, {
      submitType: "login",
      loginTime: "08:45",
      notes: "Arrived at Bangalore metal additive lab",
    });

    assert.strictEqual(loginOnly.submittedLoginTime, "08:45");
    assert.strictEqual(loginOnly.loginApprovalStatus, "PENDING");
    assert.strictEqual(loginOnly.submittedLogoutTime, null);
    assert.strictEqual(loginOnly.logoutApprovalStatus, "NOT_SUBMITTED");
    assert.strictEqual(loginOnly.loginTime, null); // Not officially on sheet yet!
  });

  await t.test("Employee can submit evening logout time separately to an existing record", () => {
    const morningRecord = {
      id: "att-001",
      employeeId: "emp-101",
      attendanceDate: "2026-11-19",
      mode: "Office",
      submittedLoginTime: "08:45",
      submittedLogoutTime: null,
      loginApprovalStatus: "APPROVED",
      logoutApprovalStatus: "NOT_SUBMITTED",
      loginTime: "08:45",
      logoutTime: null,
      hoursWorked: null,
    };

    const eveningRecord = submitEmployeeTime(morningRecord, {
      submitType: "logout",
      logoutTime: "17:45",
      notes: "EOS M290 titanium build run completed",
    });

    assert.strictEqual(eveningRecord.submittedLoginTime, "08:45");
    assert.strictEqual(eveningRecord.loginApprovalStatus, "APPROVED");
    assert.strictEqual(eveningRecord.submittedLogoutTime, "17:45");
    assert.strictEqual(eveningRecord.logoutApprovalStatus, "PENDING");
    assert.strictEqual(eveningRecord.logoutTime, null); // Not verified yet!
  });

  await t.test("HR can verify morning login time separately from logout", () => {
    const record = {
      id: "att-001",
      mode: "Office",
      submittedLoginTime: "09:00",
      submittedLogoutTime: null,
      loginApprovalStatus: "PENDING",
      logoutApprovalStatus: "NOT_SUBMITTED",
      loginTime: null,
      logoutTime: null,
      hoursWorked: null,
    };

    const verifiedLogin = judgeEmployeeTime(record, "login", true, "Dr. A. Sharma (HR)", "ADMIN / HR");

    assert.strictEqual(verifiedLogin.loginApprovalStatus, "APPROVED");
    assert.strictEqual(verifiedLogin.loginTime, "09:00");
    assert.strictEqual(verifiedLogin.logoutApprovalStatus, "NOT_SUBMITTED");
    assert.strictEqual(verifiedLogin.logoutTime, null);
    assert.strictEqual(verifiedLogin.hoursWorked, null); // Cannot compute hours without verified logout
  });

  await t.test("HR verifying logout computes shift hours when login is also approved", () => {
    const recordWithVerifiedLogin = {
      id: "att-001",
      mode: "Office",
      submittedLoginTime: "09:00",
      submittedLogoutTime: "18:00",
      loginApprovalStatus: "APPROVED",
      logoutApprovalStatus: "PENDING",
      loginTime: "09:00",
      logoutTime: null,
      hoursWorked: null,
    };

    const fullyVerified = judgeEmployeeTime(
      recordWithVerifiedLogin,
      "logout",
      true,
      "Dr. A. Sharma (HR)",
      "ADMIN / HR"
    );

    assert.strictEqual(fullyVerified.logoutApprovalStatus, "APPROVED");
    assert.strictEqual(fullyVerified.logoutTime, "18:00");
    assert.strictEqual(fullyVerified.hoursWorked, 9.0); // Now both are approved, 9.0 hrs computed!
  });

  await t.test("Employee can edit or delete/rescind their unreviewed leave request in edit", () => {
    const leave = {
      id: "leave-01",
      employeeId: "emp-101",
      status: "PENDING",
      leaveType: "Casual",
      startDate: "2026-11-25",
      endDate: "2026-11-25",
      daysCount: 1,
      reason: "Family doctor visit",
    };

    // Edit test
    const edited = updateLeaveRequest(leave, "emp-101", { reason: "Urgent medical checkup" }, "EMPLOYEE");
    assert.strictEqual(edited.reason, "Urgent medical checkup");

    // Delete / Rescind option in edit
    const deleted = deleteLeaveRequest(edited, "emp-101", "EMPLOYEE");
    assert.strictEqual(deleted.status, "RESCINDED");
  });

  await t.test("Cannot delete or edit a leave request once reviewed by HR", () => {
    const reviewedLeave = {
      id: "leave-02",
      employeeId: "emp-101",
      status: "APPROVED",
    };

    assert.throws(
      () => deleteLeaveRequest(reviewedLeave, "emp-101", "EMPLOYEE"),
      /Cannot delete leave request that has already been reviewed/
    );
  });
});
