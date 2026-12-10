const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function setupBrowserEnv() {
  process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE = "true";
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
  const doc = { cookie: "" };
  global.window = { localStorage, location: { origin: "http://localhost:3000" } };
  global.localStorage = localStorage;
  global.document = doc;
  return { localStorage, store };
}

function loadTsModule(relPath, cache = new Map()) {
  const fullPath = path.resolve(process.cwd(), relPath);
  if (cache.has(fullPath)) return cache.get(fullPath).exports;

  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  cache.set(fullPath, mod);

  const customRequire = (specifier) => {
    if (specifier === "@/lib/supabase/client") {
      return { createClient: () => null };
    }
    if (specifier.startsWith("@/")) {
      const target = path.join("src", specifier.slice(2)) + ".ts";
      return loadTsModule(target, cache);
    }
    if (specifier.startsWith(".")) {
      const resolved = path.relative(
        process.cwd(),
        path.resolve(path.dirname(fullPath), specifier) + ".ts"
      );
      return loadTsModule(resolved, cache);
    }
    return require(specifier);
  };

  const fn = new vm.Script(outputText, { filename: fullPath });
  const wrapper = `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`;
  const compiled = vm.runInThisContext(wrapper, { filename: fullPath });
  compiled(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));
  return mod.exports;
}

function walkSrcFiles(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walkSrcFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test("Email label replacement & self/HR profile editing with login email sync", async (t) => {
  await t.test("No UI/source files contain the phrase 'Corporate Email'", () => {
    const files = walkSrcFiles(path.join(process.cwd(), "src"));
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      assert.strictEqual(
        /corporate email/i.test(content),
        false,
        `Unexpected 'Corporate Email' found in ${file}`
      );
    }
  });

  await t.test("Employee self-update changes email, phone, name and updates login email", async () => {
    setupBrowserEnv();
    const cache = new Map();
    const { AuthService } = loadTsModule("src/features/auth/auth.service.ts", cache);
    const { EmployeeService } = loadTsModule("src/features/employees/employee.service.ts", cache);

    const loggedIn = await AuthService.signIn("preethi@galactic-3d.com", "Galactic@3D");
    assert.strictEqual(loggedIn.employeeId, "G3D-EMP-002");

    const updated = await EmployeeService.updateOwnProfile({
      employeeId: loggedIn.employeeId,
      userId: loggedIn.id,
      currentEmail: loggedIn.email,
      firstName: "Preethi",
      lastName: "Rao",
      email: "preethi.rao@galactic-3d.com",
      phone: "+91 99999 88888",
    });

    assert.strictEqual(updated.email, "preethi.rao@galactic-3d.com");
    assert.strictEqual(updated.phone, "+91 99999 88888");
    assert.strictEqual(updated.fullName, "Preethi Rao");

    const session = AuthService.getActiveSession();
    assert.strictEqual(session.email, "preethi.rao@galactic-3d.com");
    assert.strictEqual(session.fullName, "Preethi Rao");

    await AuthService.signOut();

    // Old email must no longer work
    await assert.rejects(
      () => AuthService.signIn("preethi@galactic-3d.com", "Galactic@3D"),
      /Invalid corporate credentials/
    );

    // New email must work
    const reLoggedIn = await AuthService.signIn("preethi.rao@galactic-3d.com", "Galactic@3D");
    assert.strictEqual(reLoggedIn.employeeId, "G3D-EMP-002");
    assert.strictEqual(reLoggedIn.email, "preethi.rao@galactic-3d.com");
    assert.strictEqual(reLoggedIn.role, "EMPLOYEE");
  });

  await t.test("Admin/HR email update updates login email, preserves ADMIN / HR role across reloads", async () => {
    const { localStorage } = setupBrowserEnv();
    const cache = new Map();
    const { AuthService } = loadTsModule("src/features/auth/auth.service.ts", cache);
    const { EmployeeService } = loadTsModule("src/features/employees/employee.service.ts", cache);

    const admin = await AuthService.signIn("admin@galactic-3d.com", "Galactic3D@2026");
    assert.strictEqual(admin.role, "ADMIN / HR");

    const updatedAdmin = await EmployeeService.updateOwnProfile({
      employeeId: admin.employeeId,
      userId: admin.id,
      currentEmail: admin.email,
      firstName: "Meghana",
      lastName: "Kumari",
      email: "meghana.hr@galactic-3d.com",
      phone: "+91 98450 99999",
    });

    assert.strictEqual(updatedAdmin.email, "meghana.hr@galactic-3d.com");
    assert.strictEqual(updatedAdmin.phone, "+91 98450 99999");

    await AuthService.signOut();

    // Simulate a fresh page reload (new module cache, same localStorage)
    const freshCache = new Map();
    const { AuthService: FreshAuth } = loadTsModule("src/features/auth/auth.service.ts", freshCache);

    await assert.rejects(
      () => FreshAuth.signIn("admin@galactic-3d.com", "Galactic3D@2026"),
      /Invalid corporate credentials/
    );

    const freshAdmin = await FreshAuth.signIn("meghana.hr@galactic-3d.com", "Galactic3D@2026");
    assert.strictEqual(freshAdmin.employeeId, "G3D-EMP-001");
    assert.strictEqual(freshAdmin.email, "meghana.hr@galactic-3d.com");
    assert.strictEqual(freshAdmin.role, "ADMIN / HR");
    assert.ok(localStorage.getItem("g3d_auth_accounts_v1"));
  });

  await t.test("HR editing another employee's email updates that employee's login email & rejects duplicates", async () => {
    setupBrowserEnv();
    const cache = new Map();
    const { AuthService } = loadTsModule("src/features/auth/auth.service.ts", cache);
    const { EmployeeService } = loadTsModule("src/features/employees/employee.service.ts", cache);

    // Duplicate email rejected
    await assert.rejects(
      () =>
        EmployeeService.updateEmployee("G3D-EMP-003", {
          email: "preethi@galactic-3d.com",
        }),
      /already exists/
    );

    // Valid HR edit of email & phone
    const updated = await EmployeeService.updateEmployee("G3D-EMP-003", {
      email: "kiran.tech@galactic-3d.com",
      phone: "+91 98450 77777",
    });
    assert.strictEqual(updated.email, "kiran.tech@galactic-3d.com");
    assert.strictEqual(updated.phone, "+91 98450 77777");

    await assert.rejects(
      () => AuthService.signIn("vskiran@galactic-3d.com", "Galactic@3D"),
      /Invalid corporate credentials/
    );
    const loggedIn = await AuthService.signIn("kiran.tech@galactic-3d.com", "Galactic@3D");
    assert.strictEqual(loggedIn.employeeId, "G3D-EMP-003");
  });

  await t.test("Forgot/Reset Password uses native Supabase Auth without Resend/Brevo/demo fallback", async () => {
    const forgotPage = fs.readFileSync(
      path.join(process.cwd(), "src/app/(auth)/forgot-password/page.tsx"),
      "utf8"
    );
    const resetPage = fs.readFileSync(
      path.join(process.cwd(), "src/app/(auth)/reset-password/page.tsx"),
      "utf8"
    );
    assert.strictEqual(/RESEND_API_KEY|BREVO_API_KEY|demoResetUrl/.test(forgotPage), false);
    assert.strictEqual(/PASSWORD_RECOVERY/.test(resetPage), true);
    assert.strictEqual(/exchangeCodeForSession/.test(resetPage), true);
    assert.strictEqual(/verifyOtp/.test(resetPage), true);
    assert.strictEqual(/token_hash/.test(resetPage), true);
    assert.strictEqual(/different browser/.test(resetPage), true);

    setupBrowserEnv();
    global.window.location.origin = "https://galactic-3-d-management-system.vercel.app";

    const calls = { reset: null, update: null };
    const mockSupabase = {
      auth: {
        resetPasswordForEmail: async (email, opts) => {
          calls.reset = { email, opts };
          return { error: null };
        },
        getSession: async () => ({ data: { session: { user: { email: "user@galactic-3d.com" } } } }),
        updateUser: async (attrs) => {
          calls.update = attrs;
          return { error: null };
        },
      },
    };

    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";

    try {
      const fullPath = path.resolve(process.cwd(), "src/features/auth/auth.service.ts");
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
        if (specifier === "@/lib/supabase/client") {
          return { createClient: () => mockSupabase };
        }
        return require(specifier);
      };
      const wrapper = `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`;
      const compiled = vm.runInThisContext(wrapper, { filename: fullPath });
      compiled(mod.exports, customRequire, mod, fullPath, path.dirname(fullPath));

      await mod.exports.AuthService.resetPassword("User@Galactic-3D.com");
      assert.deepStrictEqual(calls.reset, {
        email: "user@galactic-3d.com",
        opts: { redirectTo: "https://galactic-3-d-management-system.vercel.app/reset-password" },
      });

      await mod.exports.AuthService.updatePassword("NewSecure@2026");
      assert.deepStrictEqual(calls.update, { password: "NewSecure@2026" });
    } finally {
      if (prevUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (prevKey) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
      else delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    }
  });

  await t.test("No placeholder attributes remain in src/ and deleting an employee removes record & login access", async () => {
    const files = walkSrcFiles(path.join(process.cwd(), "src"));
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      assert.strictEqual(
        /\bplaceholder=/.test(content),
        false,
        `Unexpected placeholder attribute found in ${file}`
      );
    }

    setupBrowserEnv();
    const cache = new Map();
    const { AuthService } = loadTsModule("src/features/auth/auth.service.ts", cache);
    const { EmployeeService } = loadTsModule("src/features/employees/employee.service.ts", cache);

    const before = await EmployeeService.getEmployeeById("G3D-EMP-004");
    assert.ok(before);

    await EmployeeService.deleteEmployee("G3D-EMP-004");

    const after = await EmployeeService.getEmployeeById("G3D-EMP-004");
    assert.strictEqual(after, null);

    await assert.rejects(
      () => AuthService.signIn("akshay@galactic-3d.com", "Galactic@3D"),
      /Invalid corporate credentials/
    );
  });
});
