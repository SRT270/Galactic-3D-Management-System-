const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

function formatEmployeeId(seq) {
  return `G3D-EMP-${String(seq).padStart(3, "0")}`;
}

function calculateAttendanceHours(mode, loginTime, logoutTime) {
  const VALID_MODES = ["Office", "WFH", "Leave"];
  if (!VALID_MODES.includes(mode)) {
    throw new Error(`Invalid mode: ${mode}. Allowed: ${VALID_MODES.join(", ")}`);
  }

  if (mode === "Leave") {
    return { hoursWorked: 0, loginTime: null, logoutTime: null };
  }

  if (!loginTime || !logoutTime) {
    return { hoursWorked: null, loginTime, logoutTime };
  }

  const [inH, inM] = loginTime.split(":").map(Number);
  const [outH, outM] = logoutTime.split(":").map(Number);
  const inMinutes = inH * 60 + inM;
  const outMinutes = outH * 60 + outM;

  if (outMinutes < inMinutes) {
    throw new Error("Logout time cannot be earlier than login time");
  }

  const hoursWorked = Math.round(((outMinutes - inMinutes) / 60) * 100) / 100;
  return { hoursWorked, loginTime, logoutTime };
}

test("Phase 3: Database Migrations, RLS & Schema Integrity", async (t) => {
  await t.test("All SQL migration files exist in supabase/migrations", () => {
    const migrations = [
      "001_create_profiles.sql",
      "002_create_employees.sql",
      "003_create_attendance.sql",
      "004_create_leave.sql",
      "005_create_tasks.sql",
      "006_create_holidays.sql",
      "007_create_notifications.sql",
      "008_create_audit_logs.sql",
      "009_enable_rls.sql",
      "010_attendance_approval_and_leave_rescind.sql",
      "011_separate_login_logout_approval.sql",
      "012_create_employee_onboarding_documents.sql",
      "013_attendance_employee_submission_policy.sql",
      "014_audit_attendance_trigger_security_definer.sql",
      "015_attendance_read_visibility_policy.sql",
      "016_shared_leave_request_persistence.sql",
      "017_persist_notifications.sql",
    ];

    for (const file of migrations) {
      const fullPath = path.join(process.cwd(), "supabase/migrations", file);
      assert.ok(fs.existsSync(fullPath), `Migration ${file} must exist`);
      const content = fs.readFileSync(fullPath, "utf8");
      assert.ok(content.length > 50, `Migration ${file} must contain SQL`);
    }
  });

  await t.test("supabase/seed.sql exists and contains seed data", () => {
    const seedPath = path.join(process.cwd(), "supabase/seed.sql");
    assert.ok(fs.existsSync(seedPath), "seed.sql must exist");
    const sql = fs.readFileSync(seedPath, "utf8");
    assert.ok(sql.includes("G3D-EMP-001"), "Seed contains G3D-EMP-001");
    assert.ok(sql.includes("Metal 3D Printing (DMLS)"), "Seed contains Galactic 3D department");
  });

  await t.test("Employee ID generation format matches G3D-EMP-XXX", () => {
    assert.strictEqual(formatEmployeeId(1), "G3D-EMP-001");
    assert.strictEqual(formatEmployeeId(2), "G3D-EMP-002");
    assert.strictEqual(formatEmployeeId(99), "G3D-EMP-099");
    assert.strictEqual(formatEmployeeId(100), "G3D-EMP-100");
  });

  await t.test("Attendance mode strictly enforces 'Office', 'WFH', 'Leave' only", () => {
    // Valid modes pass
    assert.ok(calculateAttendanceHours("Office", "09:00", "18:00"));
    assert.ok(calculateAttendanceHours("WFH", "09:00", "18:00"));
    assert.ok(calculateAttendanceHours("Leave", null, null));

    // Invalid modes are strictly rejected
    assert.throws(() => calculateAttendanceHours("Absent", "09:00", "18:00"), /Invalid mode/);
    assert.throws(() => calculateAttendanceHours("Half-day", "09:00", "13:00"), /Invalid mode/);
    assert.throws(() => calculateAttendanceHours("Holiday", null, null), /Invalid mode/);
  });

  await t.test("Leave entries must have 0 hours and null login/logout times", () => {
    const res = calculateAttendanceHours("Leave", "09:00", "17:00");
    assert.strictEqual(res.hoursWorked, 0);
    assert.strictEqual(res.loginTime, null);
    assert.strictEqual(res.logoutTime, null);
  });

  await t.test("Working hours are automatically calculated accurately", () => {
    const standard = calculateAttendanceHours("Office", "09:00", "18:00");
    assert.strictEqual(standard.hoursWorked, 9.0);

    const fractional = calculateAttendanceHours("WFH", "09:15", "18:45");
    assert.strictEqual(fractional.hoursWorked, 9.5);

    const partial = calculateAttendanceHours("Office", "09:00", "13:30");
    assert.strictEqual(partial.hoursWorked, 4.5);
  });

  await t.test("Logout before login throws constraint exception", () => {
    assert.throws(
      () => calculateAttendanceHours("Office", "18:00", "09:00"),
      /Logout time cannot be earlier than login time/
    );
  });

  await t.test("RLS migration 009 enforces HR-only attendance mutations", () => {
    const rlsSql = fs.readFileSync(path.join(process.cwd(), "supabase/migrations/009_enable_rls.sql"), "utf8");
    assert.ok(rlsSql.includes("Only HR/Admin can create attendance records"), "Insert policy exists");
    assert.ok(rlsSql.includes("Only HR/Admin can update attendance records"), "Update policy exists");
    assert.ok(rlsSql.includes("Only HR/Admin can delete attendance records"), "Delete policy exists");
    assert.ok(rlsSql.includes("Attendance viewable by authenticated users"), "Read-only employee policy exists");
  });

  await t.test("RLS migration 013 allows the second attendance punch after first approval", () => {
    const policySql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/013_attendance_employee_submission_policy.sql"),
      "utf8"
    );
    assert.ok(policySql.includes("logout_approval_status = 'NOT_SUBMITTED'"));
    assert.ok(policySql.includes("login_approval_status = 'NOT_SUBMITTED'"));
    assert.ok(policySql.includes("time_approval_status = 'PENDING'"));
  });

  await t.test("RLS migration 014 lets the attendance audit trigger write without exposing audit inserts", () => {
    const auditSql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/014_audit_attendance_trigger_security_definer.sql"),
      "utf8"
    );
    assert.ok(auditSql.includes("SECURITY DEFINER"));
    assert.ok(auditSql.includes("SET search_path = pg_catalog, public"));
    assert.ok(auditSql.includes("INSERT INTO public.audit_logs"));
  });

  await t.test("RLS migration 015 lets admins view all records but employees only their own", () => {
    const policySql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/015_attendance_read_visibility_policy.sql"),
      "utf8"
    );
    assert.ok(policySql.includes("public.auth_is_admin()"));
    assert.ok(policySql.includes("employee_id IN"));
    assert.ok(policySql.includes("WHERE user_id = auth.uid()"));
    assert.ok(policySql.includes('DROP POLICY IF EXISTS "Attendance viewable by authenticated users"'));
  });

  await t.test("Migration 016 shares leave requests with admins and safely imports legacy requests", () => {
    const leaveSql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/016_shared_leave_request_persistence.sql"),
      "utf8"
    );
    assert.ok(leaveSql.includes("legacy_id TEXT"));
    assert.ok(leaveSql.includes("public.auth_is_admin()"));
    assert.ok(leaveSql.includes("WHERE user_id = auth.uid()"));
    assert.ok(leaveSql.includes("FOR DELETE"));
  });

  await t.test("Migration 017 persists notifications and limits employee delivery to self or admins", () => {
    const notificationSql = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/017_persist_notifications.sql"),
      "utf8"
    );
    assert.ok(notificationSql.includes("legacy_id TEXT"));
    assert.ok(notificationSql.includes("recipient_id = auth.uid()"));
    assert.ok(notificationSql.includes("WHERE role = 'ADMIN'"));
    assert.ok(notificationSql.includes("FOR DELETE"));
  });
});
