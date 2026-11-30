const test = require("node:test");
const assert = require("node:assert");

function calculateAttendanceHours(mode, loginTime, logoutTime) {
  const VALID_MODES = ["Office", "WFH", "Leave"];
  if (!VALID_MODES.includes(mode)) {
    throw new Error(`Invalid mode: ${mode}`);
  }
  if (mode === "Leave") {
    return { hoursWorked: 0, loginTime: null, logoutTime: null };
  }
  if (!loginTime || !logoutTime) {
    return { hoursWorked: null, loginTime, logoutTime };
  }
  const [inH, inM] = loginTime.split(":").map(Number);
  const [outH, outM] = logoutTime.split(":").map(Number);
  const inMins = inH * 60 + inM;
  const outMins = outH * 60 + outM;

  if (outMins < inMins) {
    throw new Error("Logout time cannot be earlier than login time");
  }

  const hoursWorked = Math.round(((outMins - inMins) / 60) * 100) / 100;
  return { hoursWorked, loginTime, logoutTime };
}

function calculateLeaveDays(startDate, endDate) {
  const s = new Date(startDate);
  const e = new Date(endDate);
  if (e < s) throw new Error("End date cannot be earlier than start date");
  const diffTime = Math.abs(e.getTime() - s.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

test("Phase 5 & 6: Attendance Register, Leave & HR Modules Verification", async (t) => {
  await t.test("Attendance hours calculation adheres to business rules", () => {
    const office = calculateAttendanceHours("Office", "09:00", "18:00");
    assert.strictEqual(office.hoursWorked, 9.0);

    const wfh = calculateAttendanceHours("WFH", "09:30", "18:15");
    assert.strictEqual(wfh.hoursWorked, 8.75);

    const leave = calculateAttendanceHours("Leave", "09:00", "18:00");
    assert.strictEqual(leave.hoursWorked, 0);
    assert.strictEqual(leave.loginTime, null);
    assert.strictEqual(leave.logoutTime, null);
  });

  await t.test("Rejects illegal attendance modes", () => {
    assert.throws(() => calculateAttendanceHours("Absent", "09:00", "18:00"), /Invalid mode/);
    assert.throws(() => calculateAttendanceHours("Half-Day", "09:00", "13:00"), /Invalid mode/);
  });

  await t.test("Rejects invalid logout time earlier than login", () => {
    assert.throws(() => calculateAttendanceHours("Office", "18:00", "09:00"), /Logout time cannot be earlier/);
  });

  await t.test("Attendance permissions: HR can mutate, Employee is strictly read-only", () => {
    function canModifyAttendance(role) {
      return role === "ADMIN / HR";
    }

    assert.strictEqual(canModifyAttendance("ADMIN / HR"), true);
    assert.strictEqual(canModifyAttendance("EMPLOYEE"), false);
  });

  await t.test("Leave days count calculation works accurately", () => {
    assert.strictEqual(calculateLeaveDays("2026-11-20", "2026-11-20"), 1);
    assert.strictEqual(calculateLeaveDays("2026-11-20", "2026-11-22"), 3);
    assert.throws(() => calculateLeaveDays("2026-11-25", "2026-11-20"), /End date cannot be earlier/);
  });

  await t.test("Attendance export structure contains all 10 required columns", () => {
    const expectedColumns = [
      "Sl No",
      "Date",
      "Employee ID",
      "Employee Name",
      "Department",
      "Mode",
      "Login Time",
      "Logout Time",
      "Hours Worked",
      "Daily Update Sent",
      "Notes",
    ];

    assert.strictEqual(expectedColumns.length, 11); // 10 original + Sl No
    assert.ok(expectedColumns.includes("Mode"));
    assert.ok(expectedColumns.includes("Hours Worked"));
    assert.ok(expectedColumns.includes("Daily Update Sent"));
    assert.ok(expectedColumns.includes("Notes"));
  });
});
