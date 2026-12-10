const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTsModule(relativePath, mocks = {}, cache = new Map()) {
  const fullPath = path.resolve(process.cwd(), relativePath);
  if (cache.has(fullPath)) return cache.get(fullPath).exports;

  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const module = { exports: {} };
  cache.set(fullPath, module);
  const customRequire = (specifier) => {
    if (Object.prototype.hasOwnProperty.call(mocks, specifier)) return mocks[specifier];
    if (specifier.startsWith("@/")) {
      return loadTsModule(
        path.join("src", specifier.slice(2)) + ".ts",
        mocks,
        cache
      );
    }
    if (specifier.startsWith(".")) {
      const target = path.relative(
        process.cwd(),
        path.resolve(path.dirname(fullPath), specifier) + ".ts"
      );
      return loadTsModule(target, mocks, cache);
    }
    return require(specifier);
  };
  const compiled = vm.runInThisContext(
    `(function(exports, require, module) { ${outputText}\n})`,
    { filename: fullPath }
  );
  compiled(module.exports, customRequire, module);
  return module.exports;
}

test("demo identities are disabled unless explicitly enabled", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousDemoFlag = process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE;
  const previousWindow = global.window;
  const previousLocalStorage = global.localStorage;
  const previousDocument = global.document;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE;

  const storage = new Map([
    ["g3d_active_user", JSON.stringify({ employeeId: "G3D-EMP-003", fullName: "V S Kiran" })],
  ]);
  global.localStorage = {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
  global.window = { localStorage: global.localStorage };
  global.document = { cookie: "" };

  t.after(() => {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
    if (previousDemoFlag === undefined) delete process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE;
    else process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE = previousDemoFlag;
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
    if (previousLocalStorage === undefined) delete global.localStorage;
    else global.localStorage = previousLocalStorage;
    if (previousDocument === undefined) delete global.document;
    else global.document = previousDocument;
  });

  const { AuthService } = loadTsModule("src/features/auth/auth.service.ts", {
    "@/lib/supabase/client": { createClient: () => null },
  });

  assert.equal(AuthService.isDemoModeEnabled(), false);
  assert.equal(AuthService.getActiveSession(), null);
  assert.equal(storage.has("g3d_active_user"), false);
  await assert.rejects(
    AuthService.signIn("vskiran@galactic-3d.com", "Galactic@3D"),
    /Supabase is not configured/
  );

  process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE = "true";
  assert.equal(AuthService.isDemoModeEnabled(), true);
  const demoUser = await AuthService.signIn("vskiran@galactic-3d.com", "Galactic@3D");
  assert.equal(demoUser.fullName, "V S Kiran");
});

test("Supabase employee lookup does not fall back to seeded profiles", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousDemoFlag = process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  delete process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE;

  t.after(() => {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = previousKey;
    if (previousDemoFlag === undefined) delete process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE;
    else process.env.NEXT_PUBLIC_ENABLE_DEMO_MODE = previousDemoFlag;
  });

  const fakeSupabase = {
    result: { data: null, error: null },
    from: (table) => {
      assert.equal(table, "employees");
      return {
        select: () => ({
          or: () => ({
            maybeSingle: async () => fakeSupabase.result,
          }),
        }),
      };
    },
  };
  const { EmployeeService } = loadTsModule(
    "src/features/employees/employee.service.ts",
    { "@/lib/supabase/client": { createClient: () => fakeSupabase } }
  );

  assert.equal(await EmployeeService.getEmployeeById("G3D-EMP-003"), null);

  fakeSupabase.result = { data: null, error: { message: "database unavailable" } };
  await assert.rejects(
    EmployeeService.getEmployeeById("G3D-EMP-003"),
    /Failed to load employee: database unavailable/
  );
});
