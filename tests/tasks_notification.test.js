const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTaskService(notifications) {
  const filePath = path.resolve(process.cwd(), "src/features/tasks/task.service.ts");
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
    if (specifier === "@/features/notifications/notification.service") {
      return { NotificationService: notifications };
    }
    return require(specifier);
  };
  const compiled = vm.runInThisContext(
    `(function(exports, require, module) { ${outputText}\n})`,
    { filename: filePath }
  );
  compiled(module.exports, customRequire, module);
  return module.exports.TaskService;
}

test("creating a task sends an in-app alert to the assigned account", async (t) => {
  const previousWindow = global.window;
  const previousLocalStorage = global.localStorage;
  const storage = new Map();
  const alerts = [];
  global.window = {};
  global.localStorage = {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value),
  };
  t.after(() => {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
    if (previousLocalStorage === undefined) delete global.localStorage;
    else global.localStorage = previousLocalStorage;
  });

  const taskService = loadTaskService({
    addNotification: async (alert) => alerts.push(alert),
  });
  const task = await taskService.createTask({
    title: "Review CAD model",
    description: "Check the latest design.",
    priority: "HIGH",
    department: "Engineering",
    assigneeName: "Employee",
    assigneeId: "employee-auth-3",
    dueDate: "2026-12-15",
  });

  assert.equal(task.title, "Review CAD model");
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].recipientId, "employee-auth-3");
  assert.equal(alerts[0].category, "TASK");
  assert.match(alerts[0].message, /Review CAD model/);

  const selfAssignedTask = await taskService.createTask(
    {
      title: "Complete daily report",
      description: "Summarize work.",
      priority: "MEDIUM",
      department: "Engineering",
      assigneeName: "Employee",
      assigneeId: "employee-auth-3",
      dueDate: "2026-12-15",
    },
    { id: "employee-auth-3", role: "EMPLOYEE" }
  );
  assert.equal(alerts[1].recipientId, "HR_ADMIN");
  assert.equal(alerts[1].title, "New Task Created");

  await taskService.updateTaskStatus(selfAssignedTask.id, "IN_PROGRESS", {
    id: "employee-auth-3",
    role: "EMPLOYEE",
  });
  assert.equal(alerts[2].recipientId, "HR_ADMIN");
  assert.equal(alerts[2].title, "Task Status Updated");
});
