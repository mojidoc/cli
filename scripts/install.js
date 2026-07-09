#!/usr/bin/env node
"use strict";

// Postinstall: download the platform-matching mojidoc-cli binary, verify its
// SHA-256 against checksums.txt, extract the binary into ./bin, and mark it
// executable.
//
// Mirrors are tried in order: a third-party CDN first (better connectivity in
// some regions), then GitHub Releases as an independently verifiable fallback.
// Both expose the identical /download/vX.Y.Z/<file> layout.
//
// Env overrides:
//   MOJIDOC_CLI_CDN_BASE_URL   primary CDN base (empty disables the CDN mirror)
//   MOJIDOC_CLI_BASE_URL       single explicit base; when set, ONLY this base is
//                              used (no CDN/GitHub fallback)
//   MOJIDOC_CLI_SKIP_DOWNLOAD  set to skip the download entirely

const fs = require("fs");
const os = require("os");
const path = require("path");
const https = require("https");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const NAME = "mojidoc-cli";

// Guard: this runs as an npm `postinstall`. Skip it when we are NOT an end-user
// install of the published package — i.e. when running inside the source repo
// (`npm install` for dev/CI). The published npm tarball ships a lean `files`
// whitelist and never includes go.mod, so its presence means the Go source tree.
if (
  process.env.MOJIDOC_CLI_SKIP_DOWNLOAD ||
  fs.existsSync(path.join(__dirname, "..", "go.mod"))
) {
  const why = process.env.MOJIDOC_CLI_SKIP_DOWNLOAD
    ? "MOJIDOC_CLI_SKIP_DOWNLOAD set"
    : "source tree detected (go.mod present)";
  console.log(`[${NAME}] ${why} — skipping binary download.`);
  process.exit(0);
}

// Version is the published npm package version.
const VERSION = require(path.join(__dirname, "..", "package.json")).version;

// Mirrors. Assets live under <base>/download/v<version>/<asset>. The CDN is
// tried first; GitHub Releases is the fallback and source of truth. An explicit
// MOJIDOC_CLI_BASE_URL overrides both with a single base (no fallback).
const GITHUB_BASE_URL = "https://github.com/mojidoc/cli/releases";
const CDN_BASE_URL =
  process.env.MOJIDOC_CLI_CDN_BASE_URL !== undefined
    ? process.env.MOJIDOC_CLI_CDN_BASE_URL
    : "https://h4.static.yximgs.com/kcdn/cdn-kcdn112361/mojidoc-cli";

function mirrorList() {
  const explicit = (process.env.MOJIDOC_CLI_BASE_URL || "").replace(/\/+$/, "");
  if (explicit) return [explicit];
  const mirrors = [];
  const cdn = (CDN_BASE_URL || "").replace(/\/+$/, "");
  if (cdn) mirrors.push(cdn);
  mirrors.push(GITHUB_BASE_URL);
  return mirrors;
}

const PLATFORM_MAP = { darwin: "darwin", linux: "linux", win32: "windows" };
const ARCH_MAP = { x64: "amd64", arm64: "arm64" };

const platform = PLATFORM_MAP[process.platform];
const arch = ARCH_MAP[process.arch];

if (!platform || !arch) {
  fail(
    `Unsupported platform: ${process.platform}-${process.arch}\n` +
      `Supported: darwin/linux (x64, arm64) and windows (x64).`
  );
}

const isWindows = process.platform === "win32";
const ext = isWindows ? ".zip" : ".tar.gz";
const archiveName = `${NAME}-${VERSION}-${platform}-${arch}${ext}`;

const binDir = path.join(__dirname, "..", "bin");
const binaryName = NAME + (isWindows ? ".exe" : "");
const dest = path.join(binDir, binaryName);

const DOWNLOAD_TIMEOUT_MS = 120_000;
const CONNECT_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 6;

function fail(msg) {
  console.error(`\n[${NAME}] install failed:\n${msg}\n`);
  process.exit(1);
}

// Download a URL to a Buffer, following redirects (GitHub asset URLs 302).
function fetchBuffer(url, redirects = 0) {
  if (redirects > MAX_REDIRECTS) {
    return Promise.reject(new Error(`Too many redirects: ${url}`));
  }
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { "Accept-Encoding": "identity", "User-Agent": NAME } },
      (res) => {
        const { statusCode, headers } = res;
        if ([301, 302, 303, 307, 308].includes(statusCode)) {
          res.resume();
          if (!headers.location) {
            reject(new Error(`Redirect without Location: ${url}`));
            return;
          }
          const next = new URL(headers.location, url).href;
          fetchBuffer(next, redirects + 1).then(resolve, reject);
          return;
        }
        if (statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${statusCode} for ${url}`));
          return;
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks)));
        res.on("error", reject);
      }
    );
    req.on("error", reject);
    // Bound the connect phase so a black-holed mirror falls back quickly,
    // then switch to the (longer) inactivity timeout once connected.
    req.setTimeout(CONNECT_TIMEOUT_MS, () => {
      req.destroy(new Error(`Timeout connecting to ${url}`));
    });
    req.on("socket", (socket) => {
      socket.once("connect", () => req.setTimeout(DOWNLOAD_TIMEOUT_MS));
    });
  });
}

// Download + checksum-verify the archive from a single mirror base. Resolves to
// the verified archive Buffer, or rejects so the caller can try the next base.
async function downloadVerified(base) {
  const downloadDir = `${base}/download/v${VERSION}`;
  const archiveBuf = await fetchBuffer(`${downloadDir}/${archiveName}`);
  const checksumsText = (
    await fetchBuffer(`${downloadDir}/checksums.txt`)
  ).toString("utf8");

  const want = expectedSha(checksumsText, archiveName);
  if (!want) {
    throw new Error(`no checksum entry for ${archiveName} in checksums.txt`);
  }
  const got = crypto.createHash("sha256").update(archiveBuf).digest("hex");
  if (got !== want) {
    throw new Error(
      `checksum mismatch for ${archiveName}\n  expected ${want}\n  actual   ${got}`
    );
  }
  return archiveBuf;
}

// Parse `<sha256>  <filename>` lines from checksums.txt.
function expectedSha(checksumsText, fileName) {
  for (const line of checksumsText.split(/\r?\n/)) {
    const m = line.trim().match(/^([0-9a-fA-F]{64})\s+\*?(.+)$/);
    if (m && path.basename(m[2].trim()) === fileName) {
      return m[1].toLowerCase();
    }
  }
  return null;
}

async function install() {
  fs.mkdirSync(binDir, { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${NAME}-`));
  const archivePath = path.join(tmpDir, archiveName);

  try {
    // Try each mirror in order; the first that downloads + verifies wins.
    const mirrors = mirrorList();
    let archiveBuf;
    let lastErr;
    for (const base of mirrors) {
      try {
        console.log(`[${NAME}] downloading ${archiveName} from ${base} ...`);
        archiveBuf = await downloadVerified(base);
        console.log(`[${NAME}] checksum OK (from ${base})`);
        break;
      } catch (e) {
        lastErr = e;
        console.error(`[${NAME}] mirror failed (${base}): ${e.message}`);
      }
    }
    if (!archiveBuf) {
      throw new Error(
        `all mirrors failed; last error:\n  ${
          lastErr ? lastErr.message : "unknown"
        }\n` +
          `Check that release v${VERSION} exists, or set MOJIDOC_CLI_BASE_URL.`
      );
    }

    fs.writeFileSync(archivePath, archiveBuf);

    // Extract the single binary.
    if (isWindows) {
      execFileSync(
        "powershell",
        [
          "-NoProfile",
          "-Command",
          `Expand-Archive -Path '${archivePath}' -DestinationPath '${tmpDir}' -Force`,
        ],
        { stdio: "ignore" }
      );
    } else {
      execFileSync("tar", ["-xzf", archivePath, "-C", tmpDir], {
        stdio: "ignore",
      });
    }

    const extracted = path.join(tmpDir, binaryName);
    if (!fs.existsSync(extracted)) {
      throw new Error(`archive did not contain ${binaryName}`);
    }

    fs.copyFileSync(extracted, dest);
    fs.chmodSync(dest, 0o755);

    console.log(`[${NAME}] v${VERSION} installed to ${dest}`);
  } catch (err) {
    fs.rmSync(dest, { force: true });
    fail(err.message);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

install();
