const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function createAttendanceStore() {
  const employee = {
    id: "employee-row-1",
    user_id: "employee-auth-1",
    employee_id: "G3D-EMP-010",
    first_name: "Test",
    last_name: "Employee",
    department: "Tech Department",
  };
  const rows = [];

  return {
    rows,
    from(table) {
      if (table === "employees") {
        return {
          select() {
            return {
              eq(column, value) {
                return {
                  maybeSingle: async () => ({
                    data: employee[column] === value ? employee : null,
                    error: null,
                  }),
                };
              },
            };
          },
        };
      }

      assert.equal(table, "attendance");
      return {
        select() {
          return {
            order: async () => ({
              data: rows.map((row) => ({ ...row, employees: employee })),
              error: null,
            }),
          };
        },
        upsert(payload) {
          return {
            select() {
              return {
                single: async () => {
                  let row = rows.find(
                    (item) =>
                      item.employee_id === payload.employee_id &&
                      item.attendance_date === payload.attendance_date
                  );
                  if (row) {
                    Object.assign(row, payload);
                  } else {
                    row = {
                      ...payload,
                      id: payload.id || "attendance-row-1",
                      created_at: "2026-12-10T09:00:00.000Z",
                      updated_at: "2026-12-10T09:00:00.000Z",
                    };
                    rows.push(row);
                  }
                  return { data: { ...row, employees: employee }, error: null };
                },
              };
            },
          };
        },
      };
    },
  };
}

function loadAttendanceService(supabase) {
  const filePath = path.resolve(process.cwd(), "src/features/attendance/attendance.service.ts");
  const source = fs.readFileSync(filePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const module = { exports: {} };
  const customRequire = (specifier) => {
    if (specifier === "@/lib/supabase/client") {
      return { createClient: () => supabase };
    }
    if (specifier === "@/features/notifications/notification.service") {
      return { NotificationService: { addNotification: async () => {} } };
    }
    if (specifier === "./attendance.utils") {
      return { calculateWorkingHours: () => null };
    }
    if (specifier === "./attendance.validation") {
      return { validateAttendanceInput: () => ({ isValid: true, error: "" }) };
    }
    return require(specifier);
  };
  const compiled = vm.runInThisContext(
    `(function(exports, require, module) { ${outputText}\n})`,
    { filename: filePath }
  );
  compiled(module.exports, customRequire, module);
  return module.exports.AttendanceService;
}

test("employee attendance submissions persist to shared Supabase records", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  t.after(() => {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
  });

  const store = createAttendanceStore();
  const employeeService = loadAttendanceService(store);
  const submitted = await employeeService.submitEmployeeTime(
    "employee-auth-1",
    { code: "G3D-EMP-010", name: "Test Employee", dept: "Tech Department" },
    {
      attendanceDate: "2026-12-10",
      mode: "Office",
      submitType: "login",
      loginTime: "08:45",
    },
    "EMPLOYEE"
  );

  assert.equal(store.rows.length, 1);
  assert.equal(store.rows[0].employee_id, "employee-row-1");
  assert.equal(store.rows[0].submitted_login_time, "08:45");
  assert.equal(store.rows[0].time_approval_status, "PENDING");
  assert.equal(submitted.employeeUserId, "employee-auth-1");

  const adminService = loadAttendanceService(store);
  const visibleToAdmin = await adminService.getAttendanceRecords();
  assert.equal(visibleToAdmin.length, 1);
  assert.equal(visibleToAdmin[0].employeeName, "Test Employee");
  assert.equal(visibleToAdmin[0].submittedLoginTime, "08:45");
  assert.equal(visibleToAdmin[0].loginApprovalStatus, "PENDING");
});
