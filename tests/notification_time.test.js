const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const sourcePath = path.resolve(
  process.cwd(),
  "src/features/notifications/notification-time.ts",
);
const source = fs.readFileSync(sourcePath, "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
});
const testModule = { exports: {} };
vm.runInThisContext(
  `(function(exports, module) { ${outputText}\n})`,
  { filename: sourcePath },
)(testModule.exports, testModule);
const { formatNotificationTime } = testModule.exports;

test("notification timestamps are rendered as relative times", () => {
  const now = Date.parse("2026-12-23T10:00:00.000Z");

  assert.equal(
    formatNotificationTime("2026-12-23T09:58:00.000Z", now),
    "2 minutes ago",
  );
  assert.equal(
    formatNotificationTime("2026-12-23T08:00:00.000Z", now),
    "2 hours ago",
  );
  assert.equal(
    formatNotificationTime("2026-12-21T22:00:00.000Z", now),
    "2 days ago",
  );
  assert.equal(
    formatNotificationTime("2026-12-22T10:00:00.000Z", now),
    "yesterday",
  );
  assert.equal(
    formatNotificationTime("2026-12-23T09:59:30.000Z", now),
    "Just now",
  );
});

test("notification timestamps safely handle future and invalid dates", () => {
  const now = Date.parse("2026-12-23T10:00:00.000Z");

  assert.equal(
    formatNotificationTime("2026-12-23T10:02:00.000Z", now),
    "in 2 minutes",
  );
  assert.equal(formatNotificationTime("not-a-date", now), "Unknown time");
});
