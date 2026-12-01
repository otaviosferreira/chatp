"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requestPasswordRecovery(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect("/login/recuperar-senha?error=email");
  }

  // Prefer Vercel's stable branch URL for Preview so Auth allow-list entries
  // do not have to be changed after every deployment.
  const deploymentHost = process.env.VERCEL_URL?.trim();
  const branchHost = process.env.VERCEL_BRANCH_URL?.trim();
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const host = process.env.VERCEL_ENV === "production"
    ? productionHost || deploymentHost
    : branchHost || deploymentHost;

  const siteUrl = host
    ? "https://" + host.replace(/^https?:\/\//i, "")
    : configuredSite && /^https:\/\//i.test(configuredSite)
      ? configuredSite.replace(/\/$/, "")
      : process.env.NODE_ENV === "development"
        ? "http://localhost:3000"
        : null;

  if (!siteUrl) redirect("/login/recuperar-senha?error=config");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    // The Reset Password email template uses .RedirectTo + .TokenHash.
    // The password page verifies the token only when the user submits the form,
    // so Microsoft 365 Safe Links cannot consume it during link prefetching.
    redirectTo: siteUrl + "/auth/definir-senha?mode=recovery",
  });

  if (error) redirect("/login/recuperar-senha?error=envio");

  // Keep the response generic to prevent account enumeration.
  redirect("/login/recuperar-senha?sent=1");
}
