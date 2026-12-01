import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createClient } from "@supabase/supabase-js";

const execFileAsync = promisify(execFile);
const PORT = Number(process.env.PORT || 10000);
const MAX_BODY = 8192;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_SIGNATURE_AGE_MS = 48 * 60 * 60 * 1000;
const CLAMAV_CONFIG = "/etc/clamav/clamd.conf";
const CLAMAV_DATABASE = "/var/lib/clamav";
const inFlightScans = new Map();

for (const name of ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SCANNER_API_TOKEN"]) {
  if (!process.env[name]) {
    process.stderr.write(`Missing required environment variable: ${name}\n`);
    process.exit(1);
  }
}

if (typeof process.getuid === "function" && process.getuid() === 0) {
  process.stderr.write("Refusing to run the ChatP scanner as root.\n");
  process.exit(1);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function getSignatureStatus() {
  const entries = await fs.readdir(CLAMAV_DATABASE, { withFileTypes: true });
  const dailyFiles = entries
    .filter((entry) => entry.isFile() && /^daily\.(cvd|cld)$/.test(entry.name));

  if (dailyFiles.length === 0) throw new Error("CLAMAV_DAILY_DEFINITIONS_MISSING");

  // Use the last successful freshclam check, not the DB file mtime.
  // A current database can remain unchanged when no new signatures are published.
  const check = await fs.stat(path.join(CLAMAV_DATABASE, ".freshclam-last-success"));
  const checkedAtMs = check.mtimeMs;
  const ageMs = Date.now() - checkedAtMs;
  if (!Number.isFinite(ageMs) || ageMs < -5 * 60 * 1000 || ageMs > MAX_SIGNATURE_AGE_MS) {
    throw new Error("CLAMAV_SIGNATURE_CHECK_STALE");
  }

  return {
    lastSuccessfulCheckAt: new Date(checkedAtMs).toISOString(),
    ageHours: Math.round(ageMs / (60 * 60 * 1000) * 10) / 10,
  };
}

async function assertClamAvReady() {
  const signatureStatus = await getSignatureStatus();
  await execFileAsync("clamdscan", ["--config-file=" + CLAMAV_CONFIG, "--ping", "1"], {
    timeout: 5000,
    maxBuffer: 64 * 1024,
  });
  return signatureStatus;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    let tooLarge = false;

    req.on("data", (chunk) => {
      if (tooLarge) return;
      data += chunk.toString("utf8");
      if (Buffer.byteLength(data) > MAX_BODY) {
        tooLarge = true;
        data = "";
      }
    });
    req.on("end", () => {
      if (tooLarge) {
        reject(new Error("BODY_TOO_LARGE"));
        return;
      }
      try {
        resolve(JSON.parse(data || "{}"));
      } catch {
        reject(new Error("INVALID_JSON"));
      }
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

async function runAttachmentScan(attachmentId) {
  const { data: attachment, error: metadataError } = await supabase.from("attachments")
    .select("id,bucket_id,object_path,original_name,extension,mime_type,size_bytes,scan_status,conversation_id,uploaded_by")
    .eq("id", attachmentId)
    .maybeSingle();

  if (metadataError || !attachment) throw new Error("ATTACHMENT_NOT_FOUND");
  if (attachment.bucket_id !== "chat-attachments"
      || !attachment.object_path.startsWith(`${attachment.conversation_id}/${attachment.uploaded_by}/`)) {
    await updateScanStatus(attachmentId, "error", "ClamAV (invalid-object-path)");
    throw new Error("ATTACHMENT_OBJECT_PATH_INVALID");
  }

  const extension = String(attachment.extension || "").toLowerCase();
  const mimeType = String(attachment.mime_type || "").toLowerCase();
  const isPdf = extension === "pdf" && mimeType === "application/pdf";
  const isJpeg = (extension === "jpg" || extension === "jpeg") && mimeType === "image/jpeg";
  if (!isPdf && !isJpeg) {
    return { status: "error", error: "UNSUPPORTED_ATTACHMENT_TYPE" };
  }

  if (Number(attachment.size_bytes) < 1 || Number(attachment.size_bytes) > MAX_FILE_SIZE) {
    await updateScanStatus(attachmentId, "error", "ClamAV (file-size-rejected)");
    return { status: "error", error: "FILE_SIZE_REJECTED" };
  }
  if (attachment.scan_status === "clean") return { status: "clean", alreadyScanned: true };
  if (attachment.scan_status === "infected") return { status: "infected" };

  let signatureStatus;
  try {
    signatureStatus = await assertClamAvReady();
  } catch (error) {
    await updateScanStatus(attachmentId, "error", "ClamAV (daemon-or-signature-unavailable)");
    throw error;
  }

  const { data: blob, error: downloadError } = await supabase.storage
    .from(attachment.bucket_id)
    .download(attachment.object_path);
  if (downloadError || !blob) throw new Error("PRIVATE_STORAGE_DOWNLOAD_FAILED");

  const bytes = Buffer.from(await blob.arrayBuffer());
  let tempDirectory;
  try {
    if (bytes.length !== Number(attachment.size_bytes) || bytes.length > MAX_FILE_SIZE) {
      await updateScanStatus(attachmentId, "error", "ClamAV (file-size-mismatch)");
      throw new Error("FILE_SIZE_MISMATCH");
    }

    const signatureMatches = isPdf
      ? bytes.subarray(0, 5).equals(Buffer.from("%PDF-"))
      : bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!signatureMatches) {
      await updateScanStatus(attachmentId, "error", "ClamAV (file-signature-mismatch)");
      return { status: "error", error: "FILE_SIGNATURE_MISMATCH" };
    }

    tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "chatp-clamav-"));
    const safeName = path.basename(attachment.original_name)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 120) || "document.bin";
    const filePath = path.join(tempDirectory, safeName);
    await fs.writeFile(filePath, bytes, { flag: "wx", mode: 0o600 });

    let version = "version-unavailable";
    try {
      const info = await execFileAsync("clamdscan", ["--version"], {
        timeout: 5000,
        maxBuffer: 64 * 1024,
      });
      version = String(info.stdout || "").trim().slice(0, 80) || version;
    } catch {
      // Diagnostic only. The clamd scan below remains authoritative.
    }

    try {
      await execFileAsync("clamdscan", [
        "--config-file=" + CLAMAV_CONFIG,
        "--no-summary",
        filePath,
      ], { timeout: 120000, maxBuffer: 1024 * 1024 });

      await updateScanStatus(attachmentId, "clean", `ClamAV ${version}`);
      return { status: "clean", engine: version, lastSuccessfulSignatureCheckAt: signatureStatus.lastSuccessfulCheckAt };
    } catch (scanError) {
      const code = Number(scanError?.code);
      const output = `${scanError?.stdout || ""}\n${scanError?.stderr || ""}`;
      if (code === 1 || /FOUND/.test(output)) {
        await updateScanStatus(attachmentId, "infected", `ClamAV ${version}`);
        return { status: "infected", engine: version };
      }

      await updateScanStatus(attachmentId, "error", `ClamAV ${version} (scan-error)`);
      throw new Error("CLAMAV_SCAN_FAILED");
    }
  } finally {
    if (tempDirectory) await fs.rm(tempDirectory, { recursive: true, force: true });
    bytes.fill(0);
  }
}

async function scanAttachment(attachmentId) {
  const existing = inFlightScans.get(attachmentId);
  if (existing) return existing;
  if (inFlightScans.size >= 2) throw new Error("SCANNER_CAPACITY_REACHED");

  const operation = runAttachmentScan(attachmentId);
  inFlightScans.set(attachmentId, operation);
  try {
    return await operation;
  } finally {
    inFlightScans.delete(attachmentId);
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "GET" && req.url === "/health") {
    try {
      const signatures = await assertClamAvReady();
      res.writeHead(200).end(JSON.stringify({
        status: "ok",
        scanner: "ClamAV",
        lastSuccessfulSignatureCheckAt: signatures.lastSuccessfulCheckAt,
        signatureAgeHours: signatures.ageHours,
      }));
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
