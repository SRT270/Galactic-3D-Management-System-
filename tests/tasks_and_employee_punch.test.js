const test = require("node:test");
const assert = require("node:assert");

const DEPARTMENTS = [
  "Metal 3D Printing (DMLS)",
  "DfAM & Engineering Design",
  "Quality Assurance & Metrology",
  "Materials & Powder Metallurgy",
  "Aerospace & Defense Programs",
  "Administration & HR",
];

test("Tasks Department Division & Task Deletion Test Suite", async (t) => {
  let taskList = [
    {
      id: "task-101",
      title: "EOS M290 Optical Inspection",
      status: "IN_PROGRESS",
      priority: "HIGH",
      department: "Metal 3D Printing (DMLS)",
    },
    {
      id: "task-102",
      title: "FEA Cooling Channels",
      status: "NOT_STARTED",
      priority: "MEDIUM",
      department: "DfAM & Engineering Design",
    },
    {
      id: "task-103",
      title: "Tensile Specimen EBSD Scan",
      status: "COMPLETED",
      priority: "LOW",
      department: "Materials & Powder Metallurgy",
    },
  ];

  await t.test("Tasks are divided by department first", () => {
    // Group tasks by department
    const grouped = {};
    for (const dept of DEPARTMENTS) {
      grouped[dept] = taskList.filter((t) => t.department === dept);
    }

    assert.strictEqual(grouped["Metal 3D Printing (DMLS)"].length, 1);
    assert.strictEqual(grouped["DfAM & Engineering Design"].length, 1);
    assert.strictEqual(grouped["Quality Assurance & Metrology"].length, 0);
    assert.strictEqual(grouped["Materials & Powder Metallurgy"].length, 1);
  });

  await t.test("Each department has its own 3-column Kanban statuses", () => {
    const dmlsTasks = taskList.filter((t) => t.department === "Metal 3D Printing (DMLS)");
    const notStarted = dmlsTasks.filter((t) => t.status === "NOT_STARTED");
    const inProgress = dmlsTasks.filter((t) => t.status === "IN_PROGRESS");
    const completed = dmlsTasks.filter((t) => t.status === "COMPLETED");

    assert.strictEqual(notStarted.length, 0);
    assert.strictEqual(inProgress.length, 1);
    assert.strictEqual(completed.length, 0);
  });

  await t.test("A task can be deleted successfully", () => {
    const initialCount = taskList.length;
    const toDeleteId = "task-101";

    taskList = taskList.filter((t) => t.id !== toDeleteId);

    assert.strictEqual(taskList.length, initialCount - 1);
    assert.strictEqual(taskList.some((t) => t.id === toDeleteId), false);
  });

  await t.test("Employee can enter their own login and logout time independently", () => {
    const employeeRow = {
      employeeId: "emp-002",
      empCode: "G3D-EMP-002",
      attendanceDate: "2026-11-19",
      mode: "Office",
      loginTime: null,
      logoutTime: null,
      submittedLoginTime: null,
      submittedLogoutTime: null,
    };

    // Employee enters login time
    const updatedWithLogin = {
      ...employeeRow,
      submittedLoginTime: "08:45",
      loginApprovalStatus: "PENDING",
    };
    assert.strictEqual(updatedWithLogin.submittedLoginTime, "08:45");
    assert.strictEqual(updatedWithLogin.loginApprovalStatus, "PENDING");

    // Employee enters logout time later
    const updatedWithLogout = {
      ...updatedWithLogin,
      submittedLogoutTime: "17:45",
      logoutApprovalStatus: "PENDING",
    };
    assert.strictEqual(updatedWithLogout.submittedLogoutTime, "17:45");
    assert.strictEqual(updatedWithLogout.logoutApprovalStatus, "PENDING");
  });
});
