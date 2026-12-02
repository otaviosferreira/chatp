// Validações compartilhadas dos fluxos de autenticação (Issue #20).
// Funções puras, sem dependência do Supabase, para poderem ser testadas.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_EMAIL_LENGTH = 254;

/** Lê o campo do formulário, remove espaços e converte para minúsculas. */
export function normalizeEmail(value: FormDataEntryValue | null | undefined): string {
  return String(value ?? "").trim().toLowerCase();
}

/** Formato básico de e-mail (não verifica domínio corporativo). */
export function isValidEmail(email: string): boolean {
  return email.length > 0 && EMAIL_PATTERN.test(email);
}

export type SiteUrlEnv = {
  VERCEL_ENV?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  NODE_ENV?: string;
};

/**
 * URL base usada nos links de e-mail de recuperação.
 * Em Preview, prefere a URL estável da branch, para que a allow-list do Auth
 * não precise mudar a cada deploy. Retorna null quando não há URL segura.
 */
export function resolveSiteUrl(env: SiteUrlEnv): string | null {
  const deploymentHost = env.VERCEL_URL?.trim();
  const branchHost = env.VERCEL_BRANCH_URL?.trim();
  const productionHost = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const configuredSite = env.NEXT_PUBLIC_SITE_URL?.trim();
  const host = env.VERCEL_ENV === "production"
    ? productionHost || deploymentHost
    : branchHost || deploymentHost;

  if (host) return "https://" + host.replace(/^https?:\/\//i, "");
  if (configuredSite && /^https:\/\//i.test(configuredSite)) return configuredSite.replace(/\/$/, "");
  if (env.NODE_ENV === "development") return "http://localhost:3000";
  return null;
}
