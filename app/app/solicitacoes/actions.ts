"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const REQUEST_TYPES = new Set(["formal_disclosure", "audit_access", "other"]);

async function requireActiveEmployee() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile, error } = await supabase.from("profiles")
    .select("status").eq("id", user.id).maybeSingle();
  if (error || profile?.status !== "active") redirect("/login?reason=inactive");
  return { supabase, user };
}

export async function createAccessRequest(formData: FormData) {
  const { supabase, user } = await requireActiveEmployee();
  const requestType = String(formData.get("request_type") ?? "").trim();
  const referenceNumber = String(formData.get("reference_number") ?? "").trim();
  const justification = String(formData.get("justification") ?? "").trim();

  if (!REQUEST_TYPES.has(requestType)
      || referenceNumber.length > 120
      || justification.length < 10
      || justification.length > 4000) {
    redirect("/app/solicitacoes?error=validation");
  }

  const { error } = await supabase.from("access_requests").insert({
    requester_id: user.id,
    request_type: requestType,
    reference_number: referenceNumber || null,
    justification,
  });

  if (error) {
    redirect(error.code === "42501"
      ? "/app/solicitacoes?error=rate"
      : "/app/solicitacoes?error=save");
  }

  revalidatePath("/app/solicitacoes");
  revalidatePath("/app/admin/solicitacoes");
  revalidatePath("/app/admin");
  redirect("/app/solicitacoes?success=1");
}
