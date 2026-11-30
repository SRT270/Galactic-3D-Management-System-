const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

test("Phase 1: Project Foundation & Design System Validation", async (t) => {
  await t.test("Logo assets exist in public/images", () => {
    assert.ok(fs.existsSync(path.join(process.cwd(), "public/images/galactic-logo.svg")), "Light logo exists");
    assert.ok(fs.existsSync(path.join(process.cwd(), "public/images/galactic-logo-white.svg")), "Dark logo exists");
    assert.ok(fs.existsSync(path.join(process.cwd(), "public/favicon.ico")), "Favicon exists");
  });

  await t.test("Design tokens defined in globals.css", () => {
    const css = fs.readFileSync(path.join(process.cwd(), "src/styles/globals.css"), "utf8");
    assert.ok(css.includes("--primary: 357 66% 51%"), "Primary crimson token exists");
    assert.ok(css.includes(".dark"), "Dark theme tokens exist");
  });

  await t.test("All 10 navigation module routes exist", () => {
    const routes = [
      "dashboard",
      "my-day",
      "employees",
      "attendance",
      "leave",
      "tasks",
      "reports",
      "holidays",
      "notifications",
      "settings",
    ];
    for (const r of routes) {
      assert.ok(
        fs.existsSync(path.join(process.cwd(), `src/app/(dashboard)/${r}/page.tsx`)),
        `Route ${r} page exists`
      );
    }
  });

  await t.test("Auth routes exist", () => {
    assert.ok(fs.existsSync(path.join(process.cwd(), "src/app/(auth)/login/page.tsx")), "Login route exists");
    assert.ok(fs.existsSync(path.join(process.cwd(), "src/app/(auth)/forgot-password/page.tsx")), "Forgot password route exists");
  });
});
