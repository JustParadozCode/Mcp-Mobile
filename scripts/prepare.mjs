#!/usr/bin/env node
// `prepare` lifecycle hook — runs automatically after `bun install` /
// `npm install` when installing from a source checkout.
//
// Builds dist/ only when that is actually possible (source present AND
// TypeScript installed). In every other situation — published tarball,
// production install without devDependencies, lockfile-only validation
// (e.g. CI or Cloudflare running `bun install --frozen-lockfile` in a
// minimal context) — it skips quietly with exit 0 instead of failing the
// whole install because `bun`/`tsc` is not on PATH. Deploys that need
// dist/ run an explicit `build` step (see Dockerfile / render.yaml).
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isWin = process.platform === "win32";
const tscBin = path.join(root, "node_modules", ".bin", isWin ? "tsc.cmd" : "tsc");

if (!existsSync(path.join(root, "src")) || !existsSync(tscBin)) {
  console.log("[prepare] skipped: source checkout or TypeScript unavailable, dist not rebuilt");
  process.exit(0);
}

const steps = [
  [process.execPath, [path.join(root, "scripts", "clean-dist.mjs")]],
  [tscBin, []],
  [process.execPath, [path.join(root, "scripts", "copy-assets.mjs")]],
];

for (const [cmd, args] of steps) {
  const result = spawnSync(cmd, args, {
    cwd: root,
    stdio: "inherit",
    // .cmd shims on Windows can only be launched through a shell.
    shell: isWin,
  });
  if (result.error) {
    console.error(`[prepare] failed to run ${cmd}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
