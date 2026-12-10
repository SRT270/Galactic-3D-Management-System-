const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadRoute(mocks) {
  const fullPath = path.resolve(
    process.cwd(),
    "src/app/api/employees/documents/route.ts"
  );
  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const module = { exports: {} };
  const compiled = vm.runInThisContext(
    `(function(exports, require, module) { ${outputText}\n})`,
    { filename: fullPath }
  );
  compiled(
    module.exports,
    (specifier) => {
      if (mocks[specifier]) return mocks[specifier];
      return require(specifier);
    },
    module
  );
  return module.exports;
}

function createAdminClient(role, documents) {
  const queriedTables = [];
  return {
    queriedTables,
    from(table) {
      queriedTables.push(table);
      return {
        select() {
          return {
            eq(column, value) {
              return {
                maybeSingle: async () => {
                  if (table === "profiles") {
                    assert.equal(column, "id");
                    assert.equal(value, "caller-1");
                    return { data: role ? { role } : null, error: null };
                  }
                  assert.equal(table, "employee_onboarding_documents");
                  assert.equal(column, "employee_id");
                  assert.equal(value, "G3D-EMP-010");
                  return {
                    data: documents ? { documents } : null,
                    error: null,
                  };
                },
              };
            },
          };
        },
      };
    },
  };
}

test("admin documents endpoint rejects unauthenticated and non-admin callers", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
  t.after(() => {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousServiceKey;
  });

  const adminClient = createAdminClient("EMPLOYEE", null);
  const unauthenticatedRoute = loadRoute({
    "@supabase/supabase-js": { createClient: () => adminClient },
    "@/lib/supabase/server": {
      createClient: async () => ({
        auth: { getUser: async () => ({ data: { user: null }, error: null }) },
      }),
    },
  });
  const request = {
    nextUrl: new URL("http://localhost/api/employees/documents?employeeId=G3D-EMP-010"),
  };
  assert.equal((await unauthenticatedRoute.GET(request)).status, 401);
  assert.deepEqual(adminClient.queriedTables, []);

  const employeeRoute = loadRoute({
    "@supabase/supabase-js": { createClient: () => adminClient },
    "@/lib/supabase/server": {
      createClient: async () => ({
        auth: {
          getUser: async () => ({
            data: { user: { id: "caller-1" } },
            error: null,
          }),
        },
      }),
    },
  });
  assert.equal((await employeeRoute.GET(request)).status, 403);
  assert.deepEqual(adminClient.queriedTables, ["profiles"]);
});

test("admin documents endpoint returns submitted files to authorized admins", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
  t.after(() => {
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previousUrl;
    if (previousServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = previousServiceKey;
  });

  const documents = {
    employeeId: "G3D-EMP-010",
    isComplete: true,
    noc: { document: { fileName: "noc.pdf", fileData: "data:application/pdf;base64,JVBERiQ=" } },
  };
  const adminClient = createAdminClient("ADMIN", documents);
  const route = loadRoute({
    "@supabase/supabase-js": { createClient: () => adminClient },
    "@/lib/supabase/server": {
      createClient: async () => ({
        auth: {
          getUser: async () => ({
            data: { user: { id: "caller-1" } },
            error: null,
          }),
        },
      }),
    },
  });

  const response = await route.GET({
    nextUrl: new URL("http://localhost/api/employees/documents?employeeId=G3D-EMP-010"),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, documents });
  assert.deepEqual(adminClient.queriedTables, ["profiles", "employee_onboarding_documents"]);
});
