/**
 * Regression: codewhale-settings used `path.join(process.env.HOME ?? "~", ...)`.
 * The `"~"` fallback is a project-relative path, so Turbopack's NFT tracer
 * walks the whole repo and emits "Encountered unexpected file in NFT list"
 * for next.config.mjs on every App Route (build noise → false fire drills).
 *
 * Guard: home-scoped joins must use os.homedir() with turbopackIgnore, matching
 * openapi/spec and #9560.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROUTE = path.join(process.cwd(), "src/app/api/cli-tools/codewhale-settings/route.ts");

test("codewhale-settings: does not use HOME ?? '~' project-relative fallback", () => {
  const src = fs.readFileSync(ROUTE, "utf8");
  // Strip block/line comments so docstrings that explain the anti-pattern don't
  // trip the guard.
  const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.equal(
    /process\.env\.HOME\s*\?\?\s*["']~["']/.test(codeOnly),
    false,
    'HOME ?? "~" makes path.join project-relative and poisons NFT tracing'
  );
  assert.equal(
    /\?\?\s*["']~["']/.test(codeOnly),
    false,
    'any ?? "~" home fallback is project-relative under path.join'
  );
});

test("codewhale-settings: home joins use os.homedir + turbopackIgnore", () => {
  const src = fs.readFileSync(ROUTE, "utf8");
  assert.match(src, /from ["']node:os["']/);
  assert.match(src, /os\.homedir\s*\(/);
  assert.match(src, /path\.join\(\s*\/\*\s*turbopackIgnore:\s*true\s*\*\/\s*os\.homedir\(\)/);
});
