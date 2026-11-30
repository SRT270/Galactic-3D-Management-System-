const test = require("node:test");
const assert = require("node:assert");

// Service function simulations mirroring src/features/attendance/attendance.service.ts
// and src/features/leave/leave.service.ts

function submitEmployeeTime(record, input, userRole) {
  const isLoginSub = input.submitType === "login" || (!!input.loginTime && !input.logoutTime);
  const isLogoutSub = input.submitType === "logout" || (!input.loginTime && !!input.logoutTime);

  const isLoginReviewed =
    record.loginApprovalStatus === "APPROVED" || record.loginApprovalStatus === "REJECTED";
  const isLogoutReviewed =
    record.logoutApprovalStatus === "APPROVED" || record.logoutApprovalStatus === "REJECTED";

  // Requirement: Employee cannot change clock-in and clock-out time after HR has reviewed
  if (userRole !== "ADMIN / HR") {
    if (
      isLoginReviewed &&
      !isLogoutSub &&
      input.loginTime &&
      input.loginTime !== (record.submittedLoginTime || record.loginTime)
    ) {
      throw new Error("Cannot change clock-in (login) time after HR has reviewed and verified it.");
    }

    if (
      isLogoutReviewed &&
      !isLoginSub &&
      input.logoutTime &&
      input.logoutTime !== (record.submittedLogoutTime || record.logoutTime)
    ) {
      throw new Error("Cannot change clock-out (logout) time after HR has reviewed and verified it.");
    }
  }

  const newSubmittedLogin = isLogoutSub
    ? record.submittedLoginTime
    : isLoginReviewed && userRole !== "ADMIN / HR"
    ? record.submittedLoginTime
    : input.loginTime || record.submittedLoginTime;

  const newSubmittedLogout = isLoginSub
    ? record.submittedLogoutTime
    : isLogoutReviewed && userRole !== "ADMIN / HR"
    ? record.submittedLogoutTime
    : input.logoutTime || record.submittedLogoutTime;

  const newLoginStatus = isLogoutSub
    ? record.loginApprovalStatus
    : isLoginReviewed && userRole !== "ADMIN / HR"
    ? record.loginApprovalStatus
    : "PENDING";

  const newLogoutStatus = isLoginSub
    ? record.logoutApprovalStatus
    : isLogoutReviewed && userRole !== "ADMIN / HR"
    ? record.logoutApprovalStatus
    : "PENDING";

  return {
    ...record,
    mode: input.mode || record.mode,
    submittedLoginTime: newSubmittedLogin,
    submittedLogoutTime: newSubmittedLogout,
    loginApprovalStatus: newLoginStatus,
    logoutApprovalStatus: newLogoutStatus,
  };
}

// Leave visibility simulation
function getLeaveRequests(allRequests, employeeId, userRole, filterStatus) {
  let list = allRequests;

  if (userRole === "ADMIN / HR") {
    if (filterStatus && filterStatus !== "All") {
      list = list.filter((r) => r.status === filterStatus);
    }
    return list;
  }

  // Non-HR employee:
  // Can only see their own requests if in "my-leaves",
  // and in rescinded section, only their OWN rescinded leaves appear
  return list.filter((r) => {
    const isMine = r.employeeId === employeeId;
    if (r.status === "RESCINDED") {
      return isMine;
    }
    if (filterStatus && filterStatus !== "All") {
      return r.status === filterStatus && isMine;
    }
    return isMine;
  });
}

test("Rescinded Leaves Visibility & Attendance Locking Suite", async (t) => {
  await t.test("Employee can only see their own rescinded leaves, but HR sees all rescinded leaves", () => {
    const mockLeaves = [
      { id: "l1", employeeId: "emp-001", employeeName: "Rajesh", status: "RESCINDED", reason: "Family event cancelled" },
      { id: "l2", employeeId: "emp-002", employeeName: "Priya", status: "RESCINDED", reason: "Doctor appointment shifted" },
      { id: "l3", employeeId: "emp-003", employeeName: "Vikram", status: "APPROVED", reason: "Conference" },
      { id: "l4", employeeId: "emp-001", employeeName: "Rajesh", status: "APPROVED", reason: "Medical" },
    ];

    // Employee 1 views rescinded leaves
    const emp1Rescinded = getLeaveRequests(mockLeaves, "emp-001", "EMPLOYEE", "RESCINDED");
    assert.strictEqual(emp1Rescinded.length, 1);
    assert.strictEqual(emp1Rescinded[0].id, "l1");
    assert.strictEqual(emp1Rescinded[0].employeeId, "emp-001");

    // Employee 2 views rescinded leaves
    const emp2Rescinded = getLeaveRequests(mockLeaves, "emp-002", "EMPLOYEE", "RESCINDED");
    assert.strictEqual(emp2Rescinded.length, 1);
    assert.strictEqual(emp2Rescinded[0].id, "l2");
    assert.strictEqual(emp2Rescinded[0].employeeId, "emp-002");

    // HR Admin views rescinded leaves - must see ALL rescinded leaves from all employees
    const hrRescinded = getLeaveRequests(mockLeaves, "hr-admin", "ADMIN / HR", "RESCINDED");
    assert.strictEqual(hrRescinded.length, 2);
    const rescindedEmpIds = hrRescinded.map((r) => r.employeeId);
    assert.ok(rescindedEmpIds.includes("emp-001"));
    assert.ok(rescindedEmpIds.includes("emp-002"));
  });

  await t.test("Employee CANNOT change their own clock-in time after HR has reviewed (APPROVED)", () => {
    const record = {
      id: "att-1",
      employeeId: "emp-001",
      submittedLoginTime: "09:05",
      loginTime: "09:05",
      loginApprovalStatus: "APPROVED",
      submittedLogoutTime: null,
      logoutApprovalStatus: "NOT_SUBMITTED",
    };

    // Employee tries to change clock-in time
    assert.throws(
      () =>
        submitEmployeeTime(
          record,
          { submitType: "login", loginTime: "08:50" },
          "EMPLOYEE"
        ),
      /Cannot change clock-in \(login\) time after HR has reviewed/
    );
  });

  await t.test("Employee CANNOT change their own clock-in time after HR has judged it false (REJECTED)", () => {
    const record = {
      id: "att-2",
      employeeId: "emp-001",
      submittedLoginTime: "11:30",
      loginTime: null,
      loginApprovalStatus: "REJECTED",
      submittedLogoutTime: null,
      logoutApprovalStatus: "NOT_SUBMITTED",
    };

    // Employee tries to change rejected clock-in time
    assert.throws(
      () =>
        submitEmployeeTime(
          record,
          { submitType: "login", loginTime: "09:00" },
          "EMPLOYEE"
        ),
      /Cannot change clock-in \(login\) time after HR has reviewed/
    );
  });

  await t.test("Employee CAN submit their clock-out time even if clock-in is already reviewed and locked", () => {
    const record = {
      id: "att-3",
      employeeId: "emp-001",
      submittedLoginTime: "09:05",
      loginTime: "09:05",
      loginApprovalStatus: "APPROVED",
      submittedLogoutTime: null,
      logoutApprovalStatus: "NOT_SUBMITTED",
    };

    // Employee clocks out in the evening
    const updated = submitEmployeeTime(
      record,
      { submitType: "logout", logoutTime: "18:15" },
      "EMPLOYEE"
    );

    assert.strictEqual(updated.loginApprovalStatus, "APPROVED");
    assert.strictEqual(updated.submittedLoginTime, "09:05");
    assert.strictEqual(updated.submittedLogoutTime, "18:15");
    assert.strictEqual(updated.logoutApprovalStatus, "PENDING");
  });

  await t.test("Employee CANNOT change their own clock-out time after HR has reviewed (APPROVED or REJECTED)", () => {
    const record = {
      id: "att-4",
      employeeId: "emp-001",
      submittedLoginTime: "09:00",
      loginTime: "09:00",
      loginApprovalStatus: "APPROVED",
      submittedLogoutTime: "18:00",
      logoutTime: "18:00",
      logoutApprovalStatus: "APPROVED",
    };

    // Employee attempts to modify clock-out time after approval
    assert.throws(
      () =>
        submitEmployeeTime(
          record,
          { submitType: "logout", logoutTime: "19:00" },
          "EMPLOYEE"
        ),
      /Cannot change clock-out \(logout\) time after HR has reviewed/
    );
  });

  await t.test("HR / Admin CAN update or adjust reviewed times when necessary", () => {
    const record = {
      id: "att-5",
      employeeId: "emp-001",
      submittedLoginTime: "09:00",
      loginTime: "09:00",
      loginApprovalStatus: "APPROVED",
      submittedLogoutTime: "18:00",
      logoutTime: "18:00",
      logoutApprovalStatus: "APPROVED",
    };

    // HR corrects the login time
    const hrAdjusted = submitEmployeeTime(
      record,
      { submitType: "login", loginTime: "09:15" },
      "ADMIN / HR"
    );

    assert.strictEqual(hrAdjusted.submittedLoginTime, "09:15");
  });
});
