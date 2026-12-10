const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("service worker bypasses auth middleware and only precaches existing public assets", () => {
  const root = process.cwd();
  const middleware = fs.readFileSync(path.join(root, "src/middleware.ts"), "utf8");
  const serviceWorker = fs.readFileSync(path.join(root, "public/sw.js"), "utf8");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "public/manifest.json"), "utf8")
  );

  assert.match(middleware, /images\/\|sw\.js/);

  const assetList = serviceWorker.match(/const STATIC_ASSETS = \[([\s\S]*?)\];/);
  assert.ok(assetList, "Service worker has a static asset allowlist");
  const assetPaths = [...assetList[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.ok(assetPaths.length > 0);
  for (const assetPath of assetPaths) {
    assert.ok(
      fs.existsSync(path.join(root, "public", assetPath.slice(1))),
      `Precached asset exists: ${assetPath}`
    );
  }

  assert.ok(manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(
      fs.existsSync(path.join(root, "public", icon.src.slice(1))),
      `Manifest icon exists: ${icon.src}`
    );
  }
  assert.match(serviceWorker, /STATIC_ASSETS\.includes\(requestUrl\.pathname\)/);
});
