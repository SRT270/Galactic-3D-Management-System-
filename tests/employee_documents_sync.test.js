const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadEmployeeDocumentsService(supabase) {
  const fullPath = path.resolve(
    process.cwd(),
    "src/features/employees/employee-documents.service.ts"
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
    { filename: fullPath }
  );
  compiled(module.exports, customRequire, module);
  return module.exports.EmployeeDocumentsService;
}

function createSupabaseStore(initialDocuments = null, upsertError = null, selectError = null) {
  const rows = new Map();
  if (initialDocuments) rows.set("G3D-EMP-001", initialDocuments);
  let upsertCalls = 0;
  return {
    rows,
    get upsertCalls() {
      return upsertCalls;
    },
    from(table) {
      assert.equal(table, "employee_onboarding_documents");
      return {
        select() {
          return {
            eq(column, value) {
              assert.equal(column, "employee_id");
              return {
              maybeSingle: async () => ({
                data: rows.has(value) ? { documents: rows.get(value) } : null,
                error: selectError ? { message: selectError } : null,
              }),
              };
            },
          };
        },
        upsert: async ({ employee_id: employeeId, documents }) => {
          upsertCalls++;
          if (upsertError) return { error: { message: upsertError } };
          rows.set(employeeId, documents);
          return { error: null };
        },
      };
    },
  };
}

const sampleDocuments = {
  employeeId: "G3D-EMP-001",
  email: "employee@example.com",
  submittedAt: "2026-12-09T10:00:00.000Z",
  isComplete: true,
  noc: { document: null },
  aadhar: {
    aadharNumber: "123456789012",
    nameOnAadhar: "Employee",
    document: { fileData: "data:image/png;base64,aadhar", fileName: "aadhar.png" },
  },
  pan: {
    panNumber: "ABCDE1234F",
    dob: "1995-01-01",
    document: { fileData: "data:image/png;base64,pan", fileName: "pan.png" },
  },
  bankDetails: {
    bankName: "Example Bank",
    accountNumber: "123456",
    ifscCode: "EXAM0001",
    accountHolderName: "Employee",
    document: { fileData: "data:application/pdf;base64,bank", fileName: "bank.pdf" },
  },
};

test("onboarding documents persist in Supabase and are returned on later reads", async (t) => {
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

  const store = createSupabaseStore();
  const service = loadEmployeeDocumentsService(store);
  const saved = await service.saveEmployeeDocuments("G3D-EMP-001", sampleDocuments);
  const loaded = await service.getEmployeeDocuments("G3D-EMP-001");

  assert.equal(store.upsertCalls, 1);
  assert.equal(loaded.employeeId, "G3D-EMP-001");
  assert.equal(loaded.noc.document, null);
  assert.equal(saved.isComplete, true);
});

test("existing browser-only documents are migrated when no shared record exists", async (t) => {
  const previousUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const previousKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const previousWindow = global.window;
  const previousLocalStorage = global.localStorage;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
  global.localStorage = {
    getItem: () => JSON.stringify(sampleDocuments),
  };
  global.window = {
    localStorage: global.localStorage,
  };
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

  const store = createSupabaseStore();
  const service = loadEmployeeDocumentsService(store);
  const loaded = await service.getEmployeeDocuments("G3D-EMP-001");

  assert.equal(store.upsertCalls, 1);
  assert.equal(store.rows.get("G3D-EMP-001").noc.document, null);
  assert.equal(loaded.isComplete, true);
});

test("legacy NOC metadata is discarded while the uploaded NOC remains optional", async (t) => {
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

  const store = createSupabaseStore({
    ...sampleDocuments,
    noc: { previousOrganization: "Legacy Org", clearanceRefNumber: "NOC-1", issueDate: "2026-01-01" },
  });
  const service = loadEmployeeDocumentsService(store);
  const loaded = await service.getEmployeeDocuments("G3D-EMP-001");

  assert.equal(loaded.isComplete, true);
  assert.deepEqual(loaded.noc, { document: null });
});

test("Aadhar, PAN, and bank files are required even when NOC is omitted", async (t) => {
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

  const service = loadEmployeeDocumentsService(createSupabaseStore());
  const saved = await service.saveEmployeeDocuments("G3D-EMP-001", {
    ...sampleDocuments,
    noc: undefined,
  });
  assert.equal(saved.isComplete, true);
  assert.equal(saved.noc.document, null);

  const updated = await service.saveEmployeeDocuments("G3D-EMP-001", {
    ...saved,
    noc: {
      document: { fileData: "data:application/pdf;base64,noc", fileName: "noc.pdf" },
    },
  });
  assert.equal(updated.isComplete, true);
  assert.equal(updated.noc.document.fileName, "noc.pdf");

  await assert.rejects(
    service.saveEmployeeDocuments("G3D-EMP-002", {
      ...sampleDocuments,
      noc: undefined,
      bankDetails: { ...sampleDocuments.bankDetails, document: undefined },
    }),
    /Upload the Aadhar, PAN, and bank documents/
  );
});

test("document submission surfaces Supabase write failures", async (t) => {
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

  const service = loadEmployeeDocumentsService(createSupabaseStore(null, "permission denied"));
  await assert.rejects(
    service.saveEmployeeDocuments("G3D-EMP-001", sampleDocuments),
    /Failed to save employee documents: permission denied/
  );
});

test("missing onboarding table errors explain which Supabase migration to apply", async (t) => {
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

  const service = loadEmployeeDocumentsService(
    createSupabaseStore(
      null,
      null,
      "Could not find the table 'public.employee_onboarding_documents' in the schema cache"
    )
  );
  await assert.rejects(
    service.getEmployeeDocuments("G3D-EMP-001"),
    /012_create_employee_onboarding_documents\.sql/
  );
});
