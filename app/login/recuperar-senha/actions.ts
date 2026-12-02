"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MAX_EMAIL_LENGTH, isValidEmail, normalizeEmail, resolveSiteUrl } from "@/lib/auth/validation";

export async function requestPasswordRecovery(formData: FormData) {
  const email = normalizeEmail(formData.get("email"));
  if (email.length > MAX_EMAIL_LENGTH || !isValidEmail(email)) {
    redirect("/login/recuperar-senha?error=email");
  }

  const siteUrl = resolveSiteUrl(process.env);

  if (!siteUrl) redirect("/login/recuperar-senha?error=config");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // The Reset Password email template uses .RedirectTo + .TokenHash.
    // The callback forwards the token; the password page verifies it only on POST.
    redirectTo: siteUrl + "/auth/confirm?flow=recovery",
  });

  if (error) redirect("/login/recuperar-senha?error=envio");

  // Keep the response generic to prevent account enumeration.
  redirect("/login/recuperar-senha?sent=1");
}
