"use strict";

const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { createClient } = require("@supabase/supabase-js");

const execFileAsync = promisify(execFile);
const PORT = Number(process.env.PORT || 10000);
const MAX_BODY = 8192;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const required = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SCANNER_API_TOKEN"];
for (const name of required) {
  if (!process.env[name]) {
    process.stderr.write(`Missing required environment variable: ${name}\n`);
    process.exit(1);
  }
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk.toString("utf8");
      if (Buffer.byteLength(data) > MAX_BODY) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try { resolve(JSON.parse(data || "{}")); }
      catch { reject(new Error("INVALID_JSON")); }
    });
    req.on("error", reject);
  });
}

async function updateScanStatus(attachmentId, status, engine) {
  const { error } = await supabase.from("attachments").update({
    scan_status: status,
    scanned_at: new Date().toISOString(),
    scan_engine: engine || "ClamAV",
  }).eq("id", attachmentId);
  if (error) throw new Error("ATTACHMENT_SCAN_STATUS_UPDATE_FAILED");
}

async function scanAttachment(attachmentId) {
  const { data: attachment, error: metadataError } = await supabase.from("attachments")
    .select("id,bucket_id,object_path,original_name,size_bytes,scan_status")
    .eq("id", attachmentId)
    .maybeSingle();
  if (metadataError || !attachment) throw new Error("ATTACHMENT_NOT_FOUND");
  if (Number(attachment.size_bytes) < 1 || Number(attachment.size_bytes) > MAX_FILE_SIZE) {
    await updateScanStatus(attachmentId, "error", "ClamAV (file-size-rejected)");
    return { status: "error", error: "FILE_SIZE_REJECTED" };
  }
  if (attachment.scan_status === "clean") return { status: "clean", alreadyScanned: true };
  if (attachment.scan_status === "infected") return { status: "infected" };

  const { data: blob, error: downloadError } = await supabase.storage
    .from(attachment.bucket_id)
    .download(attachment.object_path);
  if (downloadError || !blob) throw new Error("PRIVATE_STORAGE_DOWNLOAD_FAILED");

  const bytes = Buffer.from(await blob.arrayBuffer());
  if (bytes.length !== Number(attachment.size_bytes)) throw new Error("FILE_SIZE_MISMATCH");

  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "chatp-clamav-"));
  const safeName = path.basename(attachment.original_name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "document.bin";
  const filePath = path.join(tempDirectory, safeName);
  try {
    await fs.writeFile(filePath, bytes, { flag: "wx", mode: 0o600 });
    let version = "version-unavailable";
    try {
      const info = await execFileAsync("clamdscan", ["--version"], { timeout: 5000 });
      version = String(info.stdout || "").trim().slice(0, 80) || version;
    } catch { /* Version is diagnostic only; scan will fail closed below. */ }

    try {
      await execFileAsync("clamdscan", [
        "--config-file=/etc/clamav/clamd.conf",
        "--no-summary",
        "--fdpass",
        filePath,
      ], { timeout: 120000, maxBuffer: 1024 * 1024 });

      await updateScanStatus(attachmentId, "clean", `ClamAV ${version}`);
      return { status: "clean", engine: version };
    } catch (scanError) {
      const code = typeof scanError.code === "number" ? scanError.code : null;
      const output = `${scanError.stdout || ""}\n${scanError.stderr || ""}`;
      if (code === 1 || /FOUND/.test(output)) {
        await updateScanStatus(attachmentId, "infected", `ClamAV ${version}`);
        return { status: "infected", engine: version };
      }
      await updateScanStatus(attachmentId, "error", `ClamAV ${version} (scan-error)`);
      throw new Error("CLAMAV_SCAN_FAILED");
    }
  } finally {
    await fs.rm(tempDirectory, { recursive: true, force: true });
    bytes.fill(0);
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "GET" && req.url === "/health") {
    try {
      await execFileAsync("clamdscan", ["--config-file=/etc/clamav/clamd.conf", "--ping", "1"], { timeout: 5000 });
      res.writeHead(200).end(JSON.stringify({ status: "ok", scanner: "ClamAV" }));
    } catch {
      res.writeHead(503).end(JSON.stringify({ status: "unavailable" }));
    }
    return;
  }

  if (req.method !== "POST" || req.url !== "/scan") {
    res.writeHead(404).end(JSON.stringify({ error: "not_found" }));
    return;
  }

  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!safeEqual(token, process.env.SCANNER_API_TOKEN)) {
    res.writeHead(401).end(JSON.stringify({ error: "unauthorized" }));
    return;
  }

  try {
    const payload = await readJson(req);
    if (typeof payload.attachmentId !== "string"
        || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.attachmentId)) {
      res.writeHead(400).end(JSON.stringify({ error: "invalid_attachment_id" }));
      return;
    }
    const result = await scanAttachment(payload.attachmentId);
    const statusCode = result.status === "infected" ? 423 : 200;
    res.writeHead(statusCode).end(JSON.stringify(result));
  } catch (error) {
    const message = String(error && error.message || "SCAN_FAILED");
    process.stderr.write(`Attachment scan failed: ${message}\n`);
    res.writeHead(message === "ATTACHMENT_NOT_FOUND" ? 404 : 503)
      .end(JSON.stringify({ error: message, status: "error" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  process.stdout.write(`ChatP ClamAV scanner listening on ${PORT}\n`);
});
