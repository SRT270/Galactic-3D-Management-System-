const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function createLeaveStore() {
  const employee = {
    id: "employee-row-3",
    user_id: "employee-auth-3",
    employee_id: "G3D-EMP-003",
    first_name: "Third",
    last_name: "Employee",
    department: "Engineering",
  };
  const rows = [];
  let currentUser = { id: employee.user_id };
  let nextId = 1;

  const materialize = (row) => ({
    ...row,
    employees: employee,
    reviewer: row.reviewed_by ? { full_name: "HR Admin" } : null,
  });

  return {
    rows,
    setCurrentUser(user) {
      currentUser = user;
    },
    auth: {
      getUser: async () => ({ data: { user: currentUser }, error: null }),
    },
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

      assert.equal(table, "leave_requests");
      const createRow = (payload) => ({
        ...payload,
        id: payload.id || `leave-row-${nextId++}`,
        created_at: payload.created_at || "2026-12-10T09:00:00.000Z",
        updated_at: "2026-12-10T09:00:00.000Z",
      });

      return {
        select() {
          const query = {
            order: async () => ({ data: rows.map(materialize), error: null }),
            eq(column, value) {
              return {
                maybeSingle: async () => {
                  const row = rows.find((item) => item[column] === value);
                  return { data: row ? materialize(row) : null, error: null };
                },
                single: async () => {
                  const row = rows.find((item) => item[column] === value);
                  return { data: row ? materialize(row) : null, error: null };
                },
              };
            },
            single: async () => ({ data: null, error: new Error("Missing mutation") }),
          };
          return query;
        },
        insert(payload) {
          return {
            select() {
              return {
                single: async () => {
                  const row = createRow(payload);
                  rows.push(row);
                  return { data: materialize(row), error: null };
                },
              };
            },
          };
        },
        upsert(payload) {
          const existing = rows.find((row) => row.legacy_id === payload.legacy_id);
          if (existing) Object.assign(existing, payload);
          else rows.push(createRow(payload));
          return Promise.resolve({ error: null });
        },
      };
    },
  };
}

function loadLeaveService(supabase) {
  const filePath = path.resolve(process.cwd(), "src/features/leave/leave.service.ts");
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
    return require(specifier);
  };
  const compiled = vm.runInThisContext(
    `(function(exports, require, module) { ${outputText}\n})`,
    { filename: filePath }
  );
  compiled(module.exports, customRequire, module);
  return module.exports.LeaveService;
}

test("employee leave requests sync to Supabase and are visible to admins", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousWindow = global.window;
  const previousLocalStorage = global.localStorage;
  const storage = new Map();
  global.window = {};
  global.localStorage = {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value),
  };
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  t.after(() => {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
    if (previousLocalStorage === undefined) delete global.localStorage;
    else global.localStorage = previousLocalStorage;
  });

  storage.set(
    "g3d_leave_requests_prod",
    JSON.stringify([
      {
        id: "leave-legacy-3",
        employeeId: "employee-auth-3",
        empCode: "G3D-EMP-003",
        employeeName: "Third Employee",
        department: "Engineering",
        leaveType: "Casual",
        startDate: "2026-12-15",
        endDate: "2026-12-16",
        daysCount: 2,
        reason: "Personal",
        status: "PENDING",
        createdAt: "2026-12-10T09:00:00.000Z",
      },
    ])
  );

  const store = createLeaveStore();
  const employeeService = loadLeaveService(store);
  const employeeRequests = await employeeService.getLeaveRequests();
  assert.equal(employeeRequests.length, 1);
  assert.equal(employeeRequests[0].employeeId, "employee-auth-3");
  assert.equal(store.rows[0].employee_id, "employee-row-3");
  assert.equal(store.rows[0].legacy_id, "employee-auth-3:leave-legacy-3");
  assert.equal(storage.get("g3d_leave_requests_prod"), "[]");

  const submitted = await employeeService.applyForLeave({
    employeeId: "employee-auth-3",
    empCode: "G3D-EMP-003",
    employeeName: "Third Employee",
    department: "Engineering",
    leaveType: "Sick",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    reason: "Medical appointment",
  });
  assert.equal(store.rows.length, 2);
  assert.equal(submitted.employeeName, "Third Employee");

  store.setCurrentUser({ id: "admin-auth" });
  const adminService = loadLeaveService(store);
  const visibleToAdmin = await adminService.getLeaveRequests();
  assert.equal(visibleToAdmin.length, 2);
  assert.equal(visibleToAdmin[0].employeeName, "Third Employee");
  assert.equal(visibleToAdmin.some((request) => request.reason === "Medical appointment"), true);
});
