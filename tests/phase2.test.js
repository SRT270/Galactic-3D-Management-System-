const test = require("node:test");
const assert = require("node:assert");

// Demo users mock for test runner
const DEMO_USERS = {
  "admin@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000001",
    employeeId: "G3D-EMP-001",
    email: "admin@galactic-3d.com",
    fullName: "Dr. A. Sharma",
    role: "ADMIN / HR",
    isActive: true,
    passwordHash: "Galactic3D@2026",
  },
  "rajesh.kumar@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000002",
    employeeId: "G3D-EMP-002",
    email: "rajesh.kumar@galactic-3d.com",
    fullName: "Rajesh V. Kumar",
    role: "EMPLOYEE",
    isActive: true,
    passwordHash: "Galactic3D@2026",
  },
  "inactive@galactic-3d.com": {
    id: "00000000-0000-0000-0000-000000000099",
    employeeId: "G3D-EMP-099",
    email: "inactive@galactic-3d.com",
    fullName: "Inactive Member",
    role: "EMPLOYEE",
    isActive: false,
    passwordHash: "Galactic3D@2026",
  },
};

function authenticate(email, password) {
  const user = DEMO_USERS[email.trim().toLowerCase()];
  if (!user || user.passwordHash !== password) {
    throw new Error("Invalid corporate credentials.");
  }
  if (!user.isActive) {
    throw new Error("This employee account has been deactivated.");
  }
  const { passwordHash, ...profile } = user;
  return profile;
}

test("Phase 2: Authentication & Role Permission Verification", async (t) => {
  await t.test("HR/Admin can successfully authenticate with ADMIN / HR role", () => {
    const user = authenticate("admin@galactic-3d.com", "Galactic3D@2026");
    assert.strictEqual(user.role, "ADMIN / HR");
    assert.strictEqual(user.employeeId, "G3D-EMP-001");
    assert.strictEqual(user.isActive, true);
  });

  await t.test("Employee can successfully authenticate with EMPLOYEE role", () => {
    const user = authenticate("rajesh.kumar@galactic-3d.com", "Galactic3D@2026");
    assert.strictEqual(user.role, "EMPLOYEE");
    assert.strictEqual(user.employeeId, "G3D-EMP-002");
    assert.strictEqual(user.isActive, true);
  });

  await t.test("Invalid password throws authentication error", () => {
    assert.throws(
      () => authenticate("admin@galactic-3d.com", "WrongPassword!"),
      /Invalid corporate credentials/
    );
  });

  await t.test("Unrecognized email throws authentication error", () => {
    assert.throws(
      () => authenticate("unknown@external.com", "Galactic3D@2026"),
      /Invalid corporate credentials/
    );
  });

  await t.test("Deactivated employee accounts are blocked from logging in", () => {
    assert.throws(
      () => authenticate("inactive@galactic-3d.com", "Galactic3D@2026"),
      /This employee account has been deactivated/
    );
  });

  await t.test("Roles strictly distinguish ADMIN / HR vs EMPLOYEE", () => {
    const admin = authenticate("admin@galactic-3d.com", "Galactic3D@2026");
    const employee = authenticate("rajesh.kumar@galactic-3d.com", "Galactic3D@2026");
    assert.notStrictEqual(admin.role, employee.role);
    assert.ok(admin.role.includes("ADMIN"));
    assert.ok(employee.role === "EMPLOYEE");
  });
});
