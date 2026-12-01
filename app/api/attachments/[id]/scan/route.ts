import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 150;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "invalid_attachment_id" }, { status: 400 });

  const origin = _request.headers.get("origin");
  if (origin && origin !== _request.nextUrl.origin) {
    return NextResponse.json({ error: "origin_not_allowed" }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("status").eq("id", user.id).maybeSingle();
  if (profileError || profile?.status !== "active") {
    return NextResponse.json({ error: "inactive_employee" }, { status: 403 });
  }

  const { data: attachment, error: attachmentError } = await supabase.from("attachments")
    .select("id,scan_status")
    .eq("id", id)
    .maybeSingle();
  if (attachmentError || !attachment) return NextResponse.json({ error: "attachment_not_found" }, { status: 404 });
  if (attachment.scan_status === "clean") return NextResponse.json({ status: "clean", alreadyScanned: true });
  if (attachment.scan_status === "infected") return NextResponse.json({ error: "attachment_blocked" }, { status: 423 });

  const scannerUrl = process.env.ANTIVIRUS_SCAN_URL?.trim();
  const scannerToken = process.env.ANTIVIRUS_SCAN_TOKEN?.trim();
  if (!scannerUrl || !scannerToken) {
    return NextResponse.json({ error: "antivirus_not_configured", status: "pending" }, { status: 503 });
  }

  let endpoint: URL;
  try {
    endpoint = new URL(scannerUrl);
    if (endpoint.protocol !== "https:" && process.env.NODE_ENV !== "development") {
      return NextResponse.json({ error: "scanner_requires_https" }, { status: 503 });
    }
  } catch {
    return NextResponse.json({ error: "scanner_url_invalid" }, { status: 503 });
  }

  try {
    const response = await fetch(new URL("/scan", endpoint), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${scannerToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ attachmentId: id }),
      cache: "no-store",
      signal: AbortSignal.timeout(120000),
    });
    const result = await response.json().catch(() => ({})) as { status?: string; error?: string };
    if (!response.ok) {
      return NextResponse.json({
        error: result.error || "scanner_failed",
        status: result.status || "error",
      }, { status: response.status >= 500 ? 503 : response.status });
    }
    return NextResponse.json({ status: result.status || "pending" });
  } catch {
    return NextResponse.json({ error: "scanner_unavailable", status: "pending" }, { status: 503 });
  }
}
