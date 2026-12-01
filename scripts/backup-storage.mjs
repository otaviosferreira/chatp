import { createClient } from "@supabase/supabase-js";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const BUCKET = "chat-attachments";
const PAGE_SIZE = 100;
const MAX_RETRIES = 4;

for (const key of ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "BACKUP_AGE_RECIPIENT"]) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}

for (const command of ["age", "tar", "sha256sum"]) {
  await execFileAsync("sh", ["-lc", `command -v ${command}`]);
}

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});

function safeObjectPath(objectPath) {
  if (typeof objectPath !== "string" || objectPath.length < 1 || objectPath.length > 1024) {
    throw new Error("Invalid storage object path");
  }
  const segments = objectPath.split("/");
  if (segments.some((segment) => !segment || segment === "." || segment === ".." || /[\\\\\u0000-\u001f]/.test(segment))) {
    throw new Error("Unsafe storage object path");
  }
  return segments;
}

async function retry(operation, label) {
  let lastError;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt + 1 < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, 500 * (2 ** attempt)));
      }
    }
  }
  throw new Error(`${label} failed after ${MAX_RETRIES} attempts: ${String(lastError?.message || lastError)}`);
}

async function listAll(prefix = "") {
  const files = [];
  let offset = 0;
  while (true) {
    const { data, error } = await retry(async () => {
      const response = await supabase.storage.from(BUCKET).list(prefix, {
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (response.error) throw response.error;
      return response;
    }, `List bucket prefix ${prefix || "/"}`);

    const entries = data || [];
    for (const entry of entries) {
      if (!entry?.name || entry.name === "." || entry.name === "..") continue;
      const objectPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      safeObjectPath(objectPath);
      // Storage list returns folders without an object id; files have an id.
      if (entry.id) {
        files.push(objectPath);
      } else {
        const nested = await listAll(objectPath);
        files.push(...nested);
      }
    }

    if (entries.length < PAGE_SIZE) break;
    offset += entries.length;
  }
  return files;
}

async function main() {
  const { data: bucket, error: bucketError } = await supabase.storage.getBucket(BUCKET);
  if (bucketError || !bucket) throw new Error("Attachment bucket is missing or unavailable");
  if (bucket.public !== false) throw new Error("Refusing to back up a public attachment bucket");

  const files = await listAll();
  const backupRoot = path.resolve(process.env.BACKUP_DIR || "./.local-backups");
  await fs.mkdir(backupRoot, { recursive: true, mode: 0o700 });
  await fs.chmod(backupRoot, 0o700);

  const timestamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const base = `chatp-chat-attachments-${timestamp}`;
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "chatp-storage-backup-"));
  const archive = path.join(backupRoot, `.${base}.tar.gz`);
  const encryptedTemp = path.join(backupRoot, `.${base}.partial`);
  const encryptedFile = path.join(backupRoot, `${base}.tar.gz.age`);
  const checksumFile = `${encryptedFile}.sha256`;
  let copied = 0;

  try {
    for (const objectPath of files) {
      const { data: blob, error } = await retry(async () => {
        const response = await supabase.storage.from(BUCKET).download(objectPath);
        if (response.error || !response.data) throw response.error || new Error("Empty storage object");
        return response;
      }, `Download ${objectPath}`);

      const segments = safeObjectPath(objectPath);
      const destination = path.resolve(tempDir, ...segments);
      if (!destination.startsWith(`${tempDir}${path.sep}`)) throw new Error("Storage path escaped backup root");
      await fs.mkdir(path.dirname(destination), { recursive: true, mode: 0o700 });
      const bytes = Buffer.from(await blob.arrayBuffer());
      try {
        await fs.writeFile(destination, bytes, { flag: "wx", mode: 0o600 });
      } finally {
        bytes.fill(0);
      }
      copied += 1;
    }

    await execFileAsync("tar", ["-czf", archive, "-C", tempDir, "."], { maxBuffer: 1024 * 1024 });
    await execFileAsync("age", ["--encrypt", "--recipient", process.env.BACKUP_AGE_RECIPIENT, "--output", encryptedTemp, archive], {
      timeout: 10 * 60 * 1000,
      maxBuffer: 1024 * 1024,
    });
    await fs.chmod(encryptedTemp, 0o600);
    await fs.rename(encryptedTemp, encryptedFile);
    const { stdout } = await execFileAsync("sha256sum", [encryptedFile]);
    await fs.writeFile(checksumFile, stdout, { mode: 0o600, flag: "wx" });
    await fs.chmod(checksumFile, 0o600);
    process.stdout.write(`Encrypted Storage backup created: ${path.basename(encryptedFile)}\nObjects copied: ${copied}\nChecksum: ${path.basename(checksumFile)}\n`);
  } finally {
    await fs.rm(archive, { force: true });
    await fs.rm(encryptedTemp, { force: true });
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  process.stderr.write(`Storage backup failed: ${String(error?.message || error)}\n`);
  process.exitCode = 1;
});