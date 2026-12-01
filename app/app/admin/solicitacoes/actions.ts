"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const STATUSES = new Set(["under_review", "approved", "rejected", "completed"]);

async function requireItAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile, error } = await supabase.from("profiles")
    .select("role,status").eq("id", user.id).maybeSingle();
  if (error || profile?.status !== "active" || profile.role !== "it_admin") {
    redirect("/app?error=forbidden");
  }
  return { supabase };
}

function validUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export async function updateAccessRequest(formData: FormData) {
  const { supabase } = await requireItAdmin();
  const id = String(formData.get("request_id") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  if (!validUuid(id) || !STATUSES.has(status)) redirect("/app/admin/solicitacoes?error=validation");

  const update: Record<string, string> = { status };
  const { error } = await supabase.from("access_requests").update(update).eq("id", id);
  if (error) redirect("/app/admin/solicitacoes?error=transition");

  revalidatePath("/app/admin/solicitacoes");
  revalidatePath("/app/solicitacoes");
  redirect("/app/admin/solicitacoes?success=updated");
}

export async function recordCompanyNotification(formData: FormData) {
  const { supabase } = await requireItAdmin();
  const id = String(formData.get("request_id") ?? "").trim();
  if (!validUuid(id)) redirect("/app/admin/solicitacoes?error=validation");

  const { data: request, error: readError } = await supabase.from("access_requests")
    .select("id,status,notified_company_at,opened_at").eq("id", id).maybeSingle();
  if (readError || !request) redirect("/app/admin/solicitacoes?error=not-found");
  if (request.notified_company_at) redirect("/app/admin/solicitacoes?error=already-notified");
  if (request.status === "pending" || !request.opened_at) {
    redirect("/app/admin/solicitacoes?error=must-review");
  }

  const { error } = await supabase.from("access_requests")
    .update({ notified_company_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect("/app/admin/solicitacoes?error=notification");

  revalidatePath("/app/admin/solicitacoes");
  revalidatePath("/app/solicitacoes");
  redirect("/app/admin/solicitacoes?success=notified");
}
