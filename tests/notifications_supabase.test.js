const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function createNotificationStore() {
  const admins = [{ id: "admin-auth-1" }, { id: "admin-auth-2" }];
  const rows = [];
  let currentUser = { id: "employee-auth-1" };
  let nextId = 1;

  const toRow = (input) => ({
    id: `notification-${nextId++}`,
    is_read: false,
    created_at: "2026-12-10T09:00:00.000Z",
    ...input,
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
      if (table === "profiles") {
        return {
          select() {
            return {
              eq: async (column, value) => ({
                data: column === "role" && value === "ADMIN" ? admins : [],
                error: null,
              }),
            };
          },
        };
      }

      assert.equal(table, "notifications");
      return {
        select() {
          let selected = rows;
          const query = {
            eq(column, value) {
              selected = selected.filter((row) => row[column] === value);
              return query;
            },
            order: async () => ({ data: [...selected], error: null }),
          };
          return query;
        },
        insert(payload) {
          const inserted = payload.map(toRow);
          rows.push(...inserted);
          return Promise.resolve({ data: inserted, error: null });
        },
        upsert(payload) {
          for (const notification of payload) {
            if (!rows.some((row) => row.legacy_id === notification.legacy_id)) {
              rows.push(toRow(notification));
            }
          }
          return Promise.resolve({ error: null });
        },
        update(updates) {
          let selected = rows;
          const query = {
            eq(column, value) {
              selected = selected.filter((row) => row[column] === value);
              return query;
            },
            then(resolve) {
              selected.forEach((row) => Object.assign(row, updates));
              resolve({ error: null });
            },
          };
          return query;
        },
        delete() {
          let selected = rows;
          const query = {
            eq(column, value) {
              selected = selected.filter((row) => row[column] === value);
              return query;
            },
            then(resolve) {
              for (const row of selected) {
                const index = rows.indexOf(row);
                if (index >= 0) rows.splice(index, 1);
              }
              resolve({ error: null });
            },
          };
          return query;
        },
      };
    },
  };
}

function loadNotificationService(supabase) {
  const filePath = path.resolve(
    process.cwd(),
    "src/features/notifications/notification.service.ts"
  );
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
    return require(specifier);
  };
  const compiled = vm.runInThisContext(
    `(function(exports, require, module) { ${outputText}\n})`,
    { filename: filePath }
  );
  compiled(module.exports, customRequire, module);
  return module.exports.NotificationService;
}

test("notifications persist to Supabase and HR alerts fan out to admin profiles", async (t) => {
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

  const store = createNotificationStore();
  const notifications = loadNotificationService(store);
  const sent = await notifications.addNotification({
    recipientId: "HR_ADMIN",
    title: "New Leave Application",
    message: "Employee applied for leave.",
    category: "LEAVE",
    link: "/leave",
  });

  assert.equal(store.rows.length, 2);
  assert.deepEqual(
    store.rows.map((row) => row.recipient_id),
    ["admin-auth-1", "admin-auth-2"]
  );
  assert.equal(sent, undefined);

  store.setCurrentUser({ id: "admin-auth-2" });
  const adminInbox = await notifications.getNotifications("G3D-EMP-002", "ADMIN / HR");
  assert.equal(adminInbox.length, 1);
  assert.equal(adminInbox[0].title, "New Leave Application");

  store.setCurrentUser({ id: "employee-auth-1" });
  await notifications.addNotification({
    recipientId: "employee-auth-1",
    title: "Leave Approved",
    message: "Your leave was approved.",
    category: "LEAVE",
  });
  const employeeInbox = await notifications.getNotifications(
    "G3D-EMP-001",
    "EMPLOYEE"
  );
  assert.equal(employeeInbox.length, 1);
  assert.equal(employeeInbox[0].title, "Leave Approved");
});
