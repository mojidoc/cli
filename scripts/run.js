#!/usr/bin/env node
"use strict";

// bin shim: run the downloaded mojidoc-cli binary, passing through argv and
// stdio, and propagating its exit code.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ext = process.platform === "win32" ? ".exe" : "";
const bin = path.join(__dirname, "..", "bin", "mojidoc-cli" + ext);

if (!fs.existsSync(bin)) {
  console.error(
    `[mojidoc-cli] binary not found at ${bin}\n` +
      `Try reinstalling: npm install -g @mojidoc/cli`
  );
  process.exit(1);
}

try {
  execFileSync(bin, process.argv.slice(2), { stdio: "inherit" });
} catch (e) {
  process.exit(typeof e.status === "number" ? e.status : 1);
}
