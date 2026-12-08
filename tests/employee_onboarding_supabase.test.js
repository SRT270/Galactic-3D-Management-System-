const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTsWithMocks(relPath, mocks = {}) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  const customRequire = (specifier) => {
    if (mocks[specifier]) return mocks[specifier];
    if (specifier.startsWith("@/")) {
      return loadTsWithMocks(path.join("src", specifier.slice(2)) + ".ts", mocks);
    }
    if (specifier.startsWith(".")) {
      const resolved = path.relative(
        process.cwd(),
        path.resolve(path.dirname(fullPath), specifier) + ".ts"
      );
      return loadTsWithMocks(resolved, mocks);
    }
    return require(specifier);
  };

  const wrapper = `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`;
  const compiled = vm.runInThisContext(wrapper, { filename: fullPath });
  compiled(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function createFakeSupabaseAdmin(initialState = {}) {
  const authUsers = [...(initialState.authUsers || [])];
  const profiles = [...(initialState.profiles || [])];
  const employees = [...(initialState.employees || [])];
  let seq = 100;

  return {
    state: { authUsers, profiles, employees },
    auth: {
      admin: {
        listUsers: async () => ({ data: { users: authUsers }, error: null }),
        createUser: async ({ email, password, user_metadata }) => {
          const dup = authUsers.find((u) => u.email.toLowerCase() === email.toLowerCase());
          if (dup) {
            return { data: { user: null }, error: { message: "User already registered" } };
          }
          const user = {
            id: `auth-uuid-${++seq}`,
            email: email.toLowerCase(),
            password,
            user_metadata,
          };
          authUsers.push(user);
          return { data: { user }, error: null };
        },
      },
    },
    from: (table) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: (col, val) => ({
              maybeSingle: async () => ({
                data: profiles.find((p) => p[col] === val) || null,
                error: null,
              }),
            }),
          }),
          upsert: async (row) => {
            const idx = profiles.findIndex((p) => p.id === row.id);
            if (idx >= 0) profiles[idx] = { ...profiles[idx], ...row };
            else profiles.push({ ...row });
            return { error: null };
          },
        };
      }

      if (table === "employees") {
        return {
          select: () => ({
            ilike: (col, val) => ({
              maybeSingle: async () => ({
                data:
                  employees.find(
                    (e) => String(e[col] || "").toLowerCase() === String(val).toLowerCase()
                  ) || null,
                error: null,
              }),
            }),
            then: (resolve) => resolve({ data: employees, error: null }),
          }),
          insert: (row) => ({
            select: () => ({
              single: async () => {
                const inserted = {
                  id: `emp-uuid-${++seq}`,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                  ...row,
                };
                employees.push(inserted);
                return { data: inserted, error: null };
              },
            }),
          }),
          update: (patch) => ({
            eq: (col, val) => ({
              select: () => ({
                single: async () => {
                  const idx = employees.findIndex((e) => e[col] === val);
                  if (idx < 0) return { data: null, error: { message: "Not found" } };
                  employees[idx] = { ...employees[idx], ...patch };
                  return { data: employees[idx], error: null };
                },
              }),
            }),
          }),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    },
  };
}

const VALID_INPUT = {
  firstName: "Ramesh",
  lastName: "Patel",
  email: "ramesh.patel@galactic-3d.com",
  phone: "+91 98450 12345",
  department: "Tech Department",
  designation: "Additive Engineer",
  joiningDate: "2026-12-08",
  employmentType: "Full-Time",
  workMode: "Office",
};

test("Supabase Employee Onboarding API & Idempotent Retry Suite", async (t) => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const prevService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";

  t.after(() => {
    if (prevUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (prevAnon) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
    else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (prevService) process.env.SUPABASE_SERVICE_ROLE_KEY = prevService;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  await t.test("Rejects unauthenticated and non-admin callers", async () => {
    const adminDb = createFakeSupabaseAdmin({
      profiles: [{ id: "emp-caller", role: "EMPLOYEE" }],
    });

    const unauthRoute = loadTsWithMocks("src/app/api/employees/onboard/route.ts", {
      "@supabase/supabase-js": { createClient: () => adminDb },
      "@/lib/supabase/server": {
        createClient: async () => ({
          auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        }),
      },
    });
    const unauthRes = await unauthRoute.POST({ json: async () => VALID_INPUT });
    assert.strictEqual(unauthRes.status, 401);

    const empRoute = loadTsWithMocks("src/app/api/employees/onboard/route.ts", {
      "@supabase/supabase-js": { createClient: () => adminDb },
      "@/lib/supabase/server": {
        createClient: async () => ({
          auth: { getUser: async () => ({ data: { user: { id: "emp-caller" } }, error: null }) },
        }),
      },
    });
    const empRes = await empRoute.POST({ json: async () => VALID_INPUT });
    assert.strictEqual(empRes.status, 403);
  });

  await t.test("Creates Auth user, profile, employee record, and blocks duplicate onboarding", async () => {
    const adminDb = createFakeSupabaseAdmin({
      authUsers: [{ id: "admin-1", email: "admin@galactic-3d.com" }],
      profiles: [{ id: "admin-1", email: "admin@galactic-3d.com", role: "ADMIN" }],
      employees: [
        {
          id: "emp-1",
          user_id: "admin-1",
          employee_id: "G3D-EMP-001",
          first_name: "Meghana",
          last_name: "Kumari",
          email: "admin@galactic-3d.com",
          department: "Administration & HR",
          is_active: true,
        },
      ],
    });

    const route = loadTsWithMocks("src/app/api/employees/onboard/route.ts", {
      "@supabase/supabase-js": { createClient: () => adminDb },
      "@/lib/supabase/server": {
        createClient: async () => ({
          auth: { getUser: async () => ({ data: { user: { id: "admin-1" } }, error: null }) },
        }),
      },
    });

    const res = await route.POST({ json: async () => VALID_INPUT });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.ok, true);
    assert.strictEqual(body.employee.employeeId, "G3D-EMP-002");
    assert.strictEqual(body.employee.email, "ramesh.patel@galactic-3d.com");
    assert.strictEqual(adminDb.state.authUsers.length, 2);
    assert.strictEqual(adminDb.state.profiles.length, 2);
    assert.strictEqual(adminDb.state.employees.length, 2);

    // Retrying after full completion returns 409 without duplicating or deleting
    const dupRes = await route.POST({ json: async () => VALID_INPUT });
    assert.strictEqual(dupRes.status, 409);
    assert.strictEqual(adminDb.state.authUsers.length, 2);
    assert.strictEqual(adminDb.state.employees.length, 2);
  });

  await t.test("Recovers idempotently from partial failure (Auth user exists without employee record)", async () => {
    const adminDb = createFakeSupabaseAdmin({
      authUsers: [
        { id: "admin-1", email: "admin@galactic-3d.com" },
        { id: "partial-user-2", email: "ramesh.patel@galactic-3d.com" },
      ],
      profiles: [{ id: "admin-1", email: "admin@galactic-3d.com", role: "ADMIN" }],
      employees: [
        {
          id: "emp-1",
          user_id: "admin-1",
          employee_id: "G3D-EMP-001",
          email: "admin@galactic-3d.com",
        },
      ],
    });

    const route = loadTsWithMocks("src/app/api/employees/onboard/route.ts", {
      "@supabase/supabase-js": { createClient: () => adminDb },
      "@/lib/supabase/server": {
        createClient: async () => ({
          auth: { getUser: async () => ({ data: { user: { id: "admin-1" } }, error: null }) },
        }),
      },
    });

    const res = await route.POST({ json: async () => VALID_INPUT });
    assert.strictEqual(res.status, 200);
    const body = await res.json();
    assert.strictEqual(body.employee.userId, "partial-user-2");
    assert.strictEqual(adminDb.state.authUsers.length, 2);
    assert.strictEqual(adminDb.state.profiles.length, 2);
    assert.strictEqual(adminDb.state.employees.length, 2);
  });

  await t.test("EmployeeService.getEmployees searches Supabase records & AuthService signs in new employee", async () => {
    const rows = [
      {
        id: "emp-2",
        user_id: "auth-2",
        employee_id: "G3D-EMP-002",
        first_name: "Ramesh",
        last_name: "Patel",
        email: "ramesh.patel@galactic-3d.com",
        phone: "+91 98450 12345",
        department: "Tech Department",
        designation: "Additive Engineer",
        joining_date: "2026-12-08",
        employment_type: "Full-Time",
        work_mode: "Office",
        is_active: true,
        created_at: "2026-12-08T00:00:00Z",
        updated_at: "2026-12-08T00:00:00Z",
      },
    ];

    const fakeBrowserClient = {
      from: () => {
        const chain = {
          eq: () => chain,
          then: (resolve) => resolve({ data: rows, error: null }),
        };
        return {
          select: () => ({
            ...chain,
            eq: () => ({
              single: async () => ({
                data: {
                  id: "auth-2",
                  email: "ramesh.patel@galactic-3d.com",
                  full_name: "Ramesh Patel",
                  role: "EMPLOYEE",
                  theme_preference: "system",
                  employees: [rows[0]],
                },
                error: null,
              }),
            }),
          }),
        };
      },
      auth: {
        signInWithPassword: async ({ email }) => ({
          data: { user: { id: "auth-2", email } },
          error: null,
        }),
      },
    };

    const store = new Map();
    global.window = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) } };
    global.localStorage = global.window.localStorage;
    global.document = { cookie: "" };

    const { EmployeeService } = loadTsWithMocks("src/features/employees/employee.service.ts", {
      "@/lib/supabase/client": { createClient: () => fakeBrowserClient },
    });
    const { AuthService } = loadTsWithMocks("src/features/auth/auth.service.ts", {
      "@/lib/supabase/client": { createClient: () => fakeBrowserClient },
    });

    const found = await EmployeeService.getEmployees({ search: "ramesh" });
    assert.strictEqual(found.length, 1);
    assert.strictEqual(found[0].employeeId, "G3D-EMP-002");

    const signedIn = await AuthService.signIn("ramesh.patel@galactic-3d.com", "Galactic@3D");
    assert.strictEqual(signedIn.employeeId, "G3D-EMP-002");
    assert.strictEqual(signedIn.role, "EMPLOYEE");
  });
});
