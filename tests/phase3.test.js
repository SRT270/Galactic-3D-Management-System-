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
      "018_shared_dashboard_attendance_summary.sql",
      "019_share_tasks_across_users.sql",
      "020_notify_hr_on_attendance_submission.sql",
      "021_notify_admins_of_employee_activity.sql",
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

  await t.test("Migrations 013-017 support shared employee attendance, leave, and notifications", () => {
    const migration = (name) =>
      fs.readFileSync(path.join(process.cwd(), "supabase/migrations", name), "utf8");

    assert.match(
      migration("013_attendance_employee_submission_policy.sql"),
      /auth\.uid\(\)/,
      "Employee attendance updates are scoped to the signed-in user"
    );
    assert.match(
      migration("014_audit_attendance_trigger_security_definer.sql"),
      /SECURITY DEFINER/i,
      "Attendance audit writes bypass caller RLS safely"
    );
    assert.match(
      migration("015_attendance_read_visibility_policy.sql"),
      /auth_is_admin\(\)/,
      "Attendance reads are available to admins"
    );
    assert.match(
      migration("016_shared_leave_request_persistence.sql"),
      /legacy_id/,
      "Leave migration supports idempotent browser-data import"
    );
    assert.match(
      migration("017_persist_notifications.sql"),
      /legacy_id/,
      "Notification migration supports idempotent browser-data import"
    );
  });

  await t.test("Dashboard attendance is shared through an aggregate without widening row access", () => {
    const migration = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/018_shared_dashboard_attendance_summary.sql"),
      "utf8"
    );
    const attendancePolicy = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/015_attendance_read_visibility_policy.sql"),
      "utf8"
    );

    assert.match(migration, /SECURITY DEFINER/i);
    assert.match(migration, /GRANT EXECUTE[\s\S]*TO authenticated/i);
    assert.match(migration, /office_count[\s\S]*wfh_count[\s\S]*leave_count/i);
    assert.doesNotMatch(migration, /login_time|logout_time|employee_name/i);
    assert.match(migration, /NOTIFY pgrst, 'reload schema'/i);
    assert.match(attendancePolicy, /employee_id IN[\s\S]*WHERE user_id = auth\.uid\(\)/i);
  });

  await t.test("Tasks are shared across authenticated users and persisted in Supabase", () => {
    const migration = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/019_share_tasks_across_users.sql"),
      "utf8"
    );
    const taskService = fs.readFileSync(
      path.join(process.cwd(), "src/features/tasks/task.service.ts"),
      "utf8"
    );

    assert.match(migration, /Tasks viewable by all authenticated users[\s\S]*USING \(TRUE\)/i);
    assert.match(migration, /Task creators and admins can delete tasks/i);
    assert.match(migration, /legacy_id/);
    assert.match(taskService, /\.from\("tasks"\)[\s\S]*\.select\("\*"\)/);
    assert.match(taskService, /\.from\("tasks"\)[\s\S]*\.insert\(/);
    assert.match(taskService, /\.from\("tasks"\)[\s\S]*\.update\(/);
  });

  await t.test("Attendance submissions create transactional HR notifications", () => {
    const migration = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/020_notify_hr_on_attendance_submission.sql"),
      "utf8"
    );
    const attendanceService = fs.readFileSync(
      path.join(process.cwd(), "src/features/attendance/attendance.service.ts"),
      "utf8"
    );

    assert.match(migration, /SECURITY DEFINER/i);
    assert.match(migration, /submitted_logout_time IS DISTINCT FROM OLD\.submitted_logout_time/i);
    assert.match(migration, /WHERE p\.role = 'ADMIN'/i);
    assert.match(migration, /AFTER INSERT OR UPDATE\s+ON public\.attendance/i);
    assert.match(migration, /No administrator profiles are configured to receive attendance notifications/i);
    const supabaseUpdateBranch = attendanceService
      .split("const saved = await this.saveSupabaseRecord(updated);")[1]
      ?.split("this.saveStoredRecords(records);")[0];
    assert.ok(supabaseUpdateBranch, "Supabase attendance update path exists");
    assert.doesNotMatch(supabaseUpdateBranch, /notifyHrOfAttendanceSubmission/);
  });

  await t.test("Employee leave, task, and onboarding activity notifies every admin", () => {
    const migration = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/021_notify_admins_of_employee_activity.sql"),
      "utf8"
    );
    const notificationService = fs.readFileSync(
      path.join(process.cwd(), "src/features/notifications/notification.service.ts"),
      "utf8"
    );

    assert.match(migration, /notify_admins_of_leave_activity/);
    assert.match(migration, /notify_admins_of_task_activity/);
    assert.match(migration, /notify_admins_of_onboarding_documents/);
    assert.match(migration, /FROM public\.profiles AS p\s+WHERE p\.role = 'ADMIN'/i);
    assert.match(migration, /No administrator profiles are configured to receive notifications/i);
    assert.match(notificationService, /input\.recipientId === "ALL"/);
    assert.match(notificationService, /input\.category === "SYSTEM"/);
  });
});
