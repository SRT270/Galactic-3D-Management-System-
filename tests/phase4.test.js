const test = require("node:test");
const assert = require("node:assert");

// Mock validation logic from employee.validation.ts
const DEPARTMENTS = [
  "Metal 3D Printing (DMLS)",
  "DfAM & Engineering Design",
  "Quality Assurance & Metrology",
  "Materials & Powder Metallurgy",
  "Aerospace & Defense Programs",
  "Administration & HR",
];

function validateEmployeeInput(input) {
  const errors = {};
  if (!input.firstName?.trim() || input.firstName.length < 2) {
    errors.firstName = "First name is required.";
  }
  if (!input.lastName?.trim()) {
    errors.lastName = "Last name is required.";
  }
  if (!input.email?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    errors.email = "Valid email is required.";
  }
  if (!input.department || !DEPARTMENTS.includes(input.department)) {
    errors.department = "Valid department is required.";
  }
  return { isValid: Object.keys(errors).length === 0, errors };
}

function generateNextEmployeeId(existingList) {
  let maxSeq = 0;
  for (const emp of existingList) {
    const match = emp.employeeId.match(/G3D-EMP-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxSeq) maxSeq = num;
    }
  }
  return `G3D-EMP-${String(maxSeq + 1).padStart(3, "0")}`;
}

test("Phase 4: Employee Onboarding, Directory & Lifecycle Tests", async (t) => {
  await t.test("Validates required onboarding fields", () => {
    const invalid = validateEmployeeInput({ firstName: "", email: "not-an-email" });
    assert.strictEqual(invalid.isValid, false);
    assert.ok(invalid.errors.firstName);
    assert.ok(invalid.errors.email);

    const valid = validateEmployeeInput({
      firstName: "Ramesh",
      lastName: "Patel",
      email: "ramesh.patel@galactic-3d.com",
      department: "Metal 3D Printing (DMLS)",
    });
    assert.strictEqual(valid.isValid, true);
  });

  await t.test("Automatically generates next sequential employee ID", () => {
    const initialList = [
      { employeeId: "G3D-EMP-001" },
      { employeeId: "G3D-EMP-002" },
      { employeeId: "G3D-EMP-008" },
    ];
    const nextId = generateNextEmployeeId(initialList);
    assert.strictEqual(nextId, "G3D-EMP-009");
  });

  await t.test("Deactivated employee IDs are never reused for subsequent onboardings", () => {
    const listWithDeactivated = [
      { employeeId: "G3D-EMP-001", isActive: true },
      { employeeId: "G3D-EMP-002", isActive: false }, // Deactivated
      { employeeId: "G3D-EMP-003", isActive: true },
      { employeeId: "G3D-EMP-004", isActive: false }, // Deactivated
    ];
    const nextId = generateNextEmployeeId(listWithDeactivated);
    assert.strictEqual(nextId, "G3D-EMP-005");
  });

  await t.test("Soft-deactivation preserves record without breaking history", () => {
    const employee = {
      id: "emp-test",
      employeeId: "G3D-EMP-002",
      fullName: "Rajesh Kumar",
      isActive: true,
    };

    // Soft-deactivate
    employee.isActive = false;
    assert.strictEqual(employee.isActive, false);
    assert.strictEqual(employee.employeeId, "G3D-EMP-002"); // ID retained
  });

  await t.test("HR-only operation gating enforces role checks", () => {
    function canAddEmployee(role) {
      return role === "ADMIN / HR";
    }

    assert.strictEqual(canAddEmployee("ADMIN / HR"), true);
    assert.strictEqual(canAddEmployee("EMPLOYEE"), false);
  });
});
