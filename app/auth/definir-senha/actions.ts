"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function setInitialPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");
  const tokenHash = String(formData.get("token_hash") ?? "").trim();
  const tokenType = String(formData.get("token_type") ?? "recovery").trim();

  // Validate all user input before consuming the one-time recovery token.
  if (password.length < 8 || password.length > 72 || password !== confirmation) {
    const actionMode = tokenType === "invite" ? "invite" : "recovery";
    const retryUrl = tokenHash
      ? `/auth/definir-senha?mode=${actionMode}&type=${actionMode}&token_hash=${encodeURIComponent(tokenHash)}&error=senha`
      : "/auth/definir-senha?error=senha";
    redirect(retryUrl);
  }

  const supabase = await createClient();

  if (tokenHash) {
    if (tokenHash.length < 10 || tokenHash.length > 512 || !["invite", "recovery"].includes(tokenType)) {
      redirect(tokenType === "invite" ? "/login?error=convite-invalido" : "/login/recuperar-senha?error=link-invalido");
    }

    // Redeem only after explicit form submission, not when email security scanners
    // prefetch the GET URL.
    const { error: verifyError } = await supabase.auth.verifyOtp({
      type: tokenType as "invite" | "recovery",
      token_hash: tokenHash,
    });
    if (verifyError) redirect(tokenType === "invite"
      ? "/login?error=convite-expirado"
      : "/login/recuperar-senha?error=link-expirado");
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    if (tokenHash) redirect("/login/recuperar-senha?error=link-expirado");
    redirect("/login");
  }

  const { error: updateError } = await supabase.auth.updateUser({ password });
  if (updateError) {
    redirect(tokenHash
      ? `/auth/definir-senha?mode=${tokenType === "invite" ? "invite" : "recovery"}&error=atualizacao`
      : "/auth/definir-senha?error=atualizacao");
  }

  // Only the demo's forced first-access flow needs Admin to clear this flag.
  // Regular self-service recovery must not depend on SUPABASE_SECRET_KEY.
  if (user.app_metadata?.force_password_change === true) {
    if (!process.env.SUPABASE_SECRET_KEY) {
      redirect("/auth/definir-senha?mode=first&error=admin-config");
    }

    const admin = createAdminClient();
    const { data: authRecord, error: authRecordError } = await admin.auth.admin.getUserById(user.id);
    if (authRecordError || !authRecord.user) {
      redirect("/auth/definir-senha?error=atualizacao");
    }

    const { error: metadataError } = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: { ...authRecord.user.app_metadata, force_password_change: false },
    });
    if (metadataError) redirect("/auth/definir-senha?error=atualizacao");

    const { error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) redirect("/auth/definir-senha?error=atualizacao");
  }

  redirect("/app");
}
