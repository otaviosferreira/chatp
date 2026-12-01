"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, isMicrosoftGraphConfigured, sendMicrosoftGraphEmail } from "@/lib/email/microsoft-graph";

const DOMAIN = (process.env.CORPORATE_EMAIL_DOMAIN || "ulife.com.br").toLowerCase().replace(/^@/, "");
const RECOVERY_COOKIE = "chatp_admin_recovery_link";
const INVITE_COOKIE = "chatp_admin_invite_link";

async function requireItAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,status").eq("id", user.id).maybeSingle();
  if (!profile || profile.status !== "active" || profile.role !== "it_admin") redirect("/app?error=forbidden");
  return { user, supabase };
}

function value(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.toLowerCase().endsWith(`@${DOMAIN}`);
}

function getPublicSiteUrl() {
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const deploymentHost = process.env.VERCEL_URL?.trim();
  const host = process.env.VERCEL_ENV === "production"
    ? productionHost || deploymentHost
    : deploymentHost;
  if (host) {
    try {
      const parsed = new URL(host.includes("://") ? host : `https://${host}`);
      if (["localhost", "127.0.0.1", "::1"].includes(parsed.hostname)) return null;
      return parsed.origin;
    } catch { return null; }
  }
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredUrl) return null;
  try {
    const parsed = new URL(configuredUrl);
    if (process.env.VERCEL && ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname)) return null;
    return parsed.origin;
  } catch { return null; }
}

function forcePublicRedirect(actionLink: string, siteUrl: string) {
  const parsed = new URL(actionLink);
  parsed.searchParams.set("redirect_to", `${siteUrl}/auth/confirm`);
  return parsed.toString();
}

async function writeAudit(actorId: string, action: string, targetId: string, metadata: Record<string, string>) {
  const admin = createAdminClient();
  const { error } = await admin.from("audit_logs").insert({
    actor_id: actorId, action, target_type: "profile", target_id: targetId, metadata,
  });
  if (error) throw new Error("A operação foi realizada, mas não foi possível registrar a auditoria. Acione a TI.");
}

export async function inviteEmployee(formData: FormData) {
  const { user } = await requireItAdmin();
  if (!process.env.SUPABASE_SECRET_KEY) redirect("/app/admin/funcionarios?error=secret");
  const fullName = value(formData, "full_name");
  const email = value(formData, "email").toLowerCase();
  const department = value(formData, "department");
  if (fullName.length < 2 || fullName.length > 160) redirect("/app/admin/funcionarios?error=nome");
  if (!validEmail(email)) redirect("/app/admin/funcionarios?error=dominio");

  const siteUrl = getPublicSiteUrl();
  if (!siteUrl) redirect("/app/admin/funcionarios?error=config");

  const admin = createAdminClient();
  const { data: generated, error: inviteError } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: {
      data: { full_name: fullName },
      redirectTo: `${siteUrl}/auth/confirm?flow=invite`,
    },
  });

  if (inviteError || !generated.user || !generated.properties?.action_link) {
    const providerCode = String(inviteError?.code ?? "");
    const providerMessage = String(inviteError?.message ?? "").toLowerCase();
    if (providerCode === "email_exists" || providerMessage.includes("already been registered") || providerMessage.includes("already exists")) {
      redirect("/app/admin/funcionarios?error=email-existente");
    }
    redirect("/app/admin/funcionarios?error=convite");
  }

  // A senha é criada pelo próprio funcionário após resgatar seu link de uso único.
  const { error: authUpdateError } = await admin.auth.admin.updateUserById(generated.user.id, {
    app_metadata: { ...generated.user.app_metadata, force_password_change: true },
  });
  if (authUpdateError) redirect("/app/admin/funcionarios?error=credencial");

  const { data: existingProfile, error: existingProfileError } = await admin
    .from("profiles").select("id,email").eq("id", generated.user.id).maybeSingle();
  if (existingProfileError || (existingProfile && existingProfile.email.toLowerCase() !== email)) {
    redirect("/app/admin/funcionarios?error=perfil");
  }

  const profileWrite = existingProfile
    ? await admin.from("profiles").update({
        full_name: fullName, department: department || null, role: "employee", status: "active",
        updated_at: new Date().toISOString(),
      }).eq("id", generated.user.id)
    : await admin.from("profiles").insert({
        id: generated.user.id, full_name: fullName, email, department: department || null,
        role: "employee", status: "active",
      });
  if (profileWrite.error) redirect("/app/admin/funcionarios?error=perfil");

  await writeAudit(user.id, "employee.invited", generated.user.id, { email, department, onboarding: "one_time_invite_link" });
  const cookieStore = await cookies();
  cookieStore.delete(INVITE_COOKIE);

  if (isMicrosoftGraphConfigured()) {
    try {
      await sendMicrosoftGraphEmail({
        to: email,
        subject: "Seu primeiro acesso ao ChatP",
        html: `<p>Olá, ${escapeHtml(fullName)}.</p>
          <p>A equipe de TI criou seu acesso ao ChatP.</p>
          <p><a href="${escapeHtml(generated.properties.action_link)}">Ativar acesso e criar senha pessoal</a></p>
          <p>O link é individual e de uso único. Ao abri-lo, escolha sua própria senha para concluir o primeiro acesso.</p>
          <p>Se não esperava este convite, avise a equipe de TI.</p>`,
      });
      await writeAudit(user.id, "employee.invite_email_sent", generated.user.id, { email, provider: "microsoft_graph" });
      revalidatePath("/app/admin/funcionarios");
      redirect("/app/admin/funcionarios?success=convite-email");
    } catch {
      // Preserve an individually scoped link so TI can deliver it through an approved channel.
      cookieStore.set(INVITE_COOKIE, generated.properties.action_link, {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
        path: "/", maxAge: 10 * 60,
      });
      revalidatePath("/app/admin/funcionarios");
      redirect("/app/admin/funcionarios?success=convite-manual&error=email-envio");
    }
  }

  cookieStore.set(INVITE_COOKIE, generated.properties.action_link, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
    path: "/", maxAge: 10 * 60,
  });
  revalidatePath("/app/admin/funcionarios");
  redirect("/app/admin/funcionarios?success=convite-manual");
}

export async function clearInviteLink() {
  await requireItAdmin();
  const cookieStore = await cookies();
  cookieStore.delete(INVITE_COOKIE);
  revalidatePath("/app/admin/funcionarios");
}

export async function generatePasswordRecoveryLink(formData: FormData) {
  const { user } = await requireItAdmin();
  if (!process.env.SUPABASE_SECRET_KEY) redirect("/app/admin/funcionarios?error=secret");
  const targetId = value(formData, "user_id");
  if (!targetId) redirect("/app/admin/funcionarios?error=nao-encontrado");

  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin.from("profiles")
    .select("id,email,status").eq("id", targetId).maybeSingle();
  if (targetError || !target) redirect("/app/admin/funcionarios?error=nao-encontrado");
  if (target.status !== "active") redirect("/app/admin/funcionarios?error=conta-desativada");

  const siteUrl = getPublicSiteUrl();
  if (!siteUrl) redirect("/app/admin/funcionarios?error=config");
  const cookieStore = await cookies();
  cookieStore.delete(RECOVERY_COOKIE);

  const { data: generated, error: recoveryError } = await admin.auth.admin.generateLink({
    type: "recovery", email: target.email, options: { redirectTo: `${siteUrl}/auth/confirm` },
  });
  if (recoveryError || !generated.properties?.action_link) redirect("/app/admin/funcionarios?error=recuperacao");

  await writeAudit(user.id, "employee.password_recovery_link_generated", target.id, { email: target.email });

  if (isMicrosoftGraphConfigured()) {
    try {
      await sendMicrosoftGraphEmail({
        to: target.email,
        subject: "Redefinição de senha do ChatP",
        html: `<p>Olá.</p>
          <p>Foi solicitada uma redefinição de senha para sua conta do ChatP.</p>
          <p><a href="${escapeHtml(generated.properties.action_link)}">Definir uma nova senha</a></p>
          <p>O link é individual e de uso único. Se você não solicitou a alteração, ignore esta mensagem e avise a TI.</p>`,
      });
      await writeAudit(user.id, "employee.password_recovery_email_sent", target.id, { email: target.email, provider: "microsoft_graph" });
    } catch {
      redirect("/app/admin/funcionarios?error=email-envio");
    }
    revalidatePath("/app/admin/funcionarios");
    redirect("/app/admin/funcionarios?success=recuperacao-email");
  }

  cookieStore.set(RECOVERY_COOKIE, forcePublicRedirect(generated.properties.action_link, siteUrl), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
    path: "/", maxAge: 10 * 60,
  });
  revalidatePath("/app/admin/funcionarios");
  redirect("/app/admin/funcionarios?success=recuperacao");
}

export async function clearRecoveryLink() {
  await requireItAdmin();
  const cookieStore = await cookies();
  cookieStore.delete(RECOVERY_COOKIE);
  revalidatePath("/app/admin/funcionarios");
}


export async function resendEmployeeInstructions(formData: FormData) {
  const { user } = await requireItAdmin();
  if (!process.env.SUPABASE_SECRET_KEY) redirect("/app/admin/funcionarios?error=secret");
  if (!isMicrosoftGraphConfigured()) redirect("/app/admin/funcionarios?error=graph-config");

  const targetId = value(formData, "user_id");
  if (!targetId) redirect("/app/admin/funcionarios?error=nao-encontrado");

  const admin = createAdminClient();
  const [{ data: target, error: targetError }, siteUrl] = await Promise.all([
    admin.from("profiles").select("id,email,full_name,status").eq("id", targetId).maybeSingle(),
    Promise.resolve(getPublicSiteUrl()),
  ]);
  if (targetError || !target) redirect("/app/admin/funcionarios?error=nao-encontrado");
  if (target.status !== "active") redirect("/app/admin/funcionarios?error=conta-desativada");
  if (!siteUrl) redirect("/app/admin/funcionarios?error=config");

  const { data: authRecord, error: authError } = await admin.auth.admin.getUserById(targetId);
  if (authError || !authRecord.user) redirect("/app/admin/funcionarios?error=nao-encontrado");

  let subject = "Instruções de acesso ao ChatP";
  let html: string;
  const mustChangePassword = authRecord.user.app_metadata?.force_password_change === true;

  if (mustChangePassword) {
    html = `<p>Olá, ${escapeHtml(target.full_name)}.</p>
      <p>Você ainda precisa concluir o primeiro acesso ao ChatP.</p>
      <p><strong>E-mail:</strong> ${escapeHtml(target.email)}<br/>
      <strong>Senha temporária da demonstração:</strong> 123456</p>
      <p>Acesse <a href="${escapeHtml(siteUrl + "/login")}">ChatP</a> e crie sua senha pessoal na primeira entrada.</p>`;
  } else {
    const { data: generated, error: recoveryError } = await admin.auth.admin.generateLink({
      type: "recovery",
      email: target.email,
      options: { redirectTo: `${siteUrl}/auth/confirm?flow=recovery` },
    });
    if (recoveryError || !generated.properties?.action_link) {
      redirect("/app/admin/funcionarios?error=recuperacao");
    }
    subject = "Redefinição de senha do ChatP";
    html = `<p>Olá, ${escapeHtml(target.full_name)}.</p>
      <p>Para escolher uma nova senha do ChatP, use o link individual abaixo:</p>
      <p><a href="${escapeHtml(generated.properties.action_link)}">Definir nova senha</a></p>
      <p>Se você não solicitou esta alteração, ignore esta mensagem e avise a TI.</p>`;
  }

  try {
    await sendMicrosoftGraphEmail({ to: target.email, subject, html });
  } catch {
    redirect("/app/admin/funcionarios?error=email-envio");
  }

  await writeAudit(user.id, "employee.access_instructions_resent", targetId, {
    email: target.email,
    first_access: mustChangePassword ? "true" : "false",
    provider: "microsoft_graph",
  });
  revalidatePath("/app/admin/funcionarios");
  redirect("/app/admin/funcionarios?success=instrucoes-enviadas");
}

export async function updateEmployee(formData: FormData) {
  const { user } = await requireItAdmin();
  if (!process.env.SUPABASE_SECRET_KEY) redirect("/app/admin/funcionarios?error=secret");
  const targetId = value(formData, "user_id");
  const fullName = value(formData, "full_name");
  const department = value(formData, "department");
  const role = value(formData, "role");
  const status = value(formData, "status");
  if (!targetId || fullName.length < 2 || fullName.length > 160) redirect("/app/admin/funcionarios?error=dados");
  if (!["employee", "it_admin"].includes(role) || !["active", "disabled"].includes(status)) redirect("/app/admin/funcionarios?error=dados");
  if (targetId === user.id && (role !== "it_admin" || status !== "active")) redirect("/app/admin/funcionarios?error=propria-conta");

  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin.from("profiles").select("id,role,status").eq("id", targetId).maybeSingle();
  if (targetError || !target) redirect("/app/admin/funcionarios?error=nao-encontrado");

  const removesAdmin = target.role === "it_admin" && target.status === "active" && (role !== "it_admin" || status !== "active");
  if (removesAdmin) {
    const { count, error: countError } = await admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "it_admin").eq("status", "active");
    if (countError || (count ?? 0) <= 1) redirect("/app/admin/funcionarios?error=ultimo-admin");
  }

  const { error } = await admin.from("profiles").update({
    full_name: fullName, department: department || null, role, status, updated_at: new Date().toISOString(),
  }).eq("id", targetId);
  if (error) redirect("/app/admin/funcionarios?error=atualizacao");
  await writeAudit(user.id, "employee.updated", targetId, { role, status, department });
  revalidatePath("/app/admin/funcionarios");
  revalidatePath("/app");
  redirect("/app/admin/funcionarios?success=atualizado");
}
