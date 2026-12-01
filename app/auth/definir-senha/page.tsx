import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setInitialPassword } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = {
  error?: string;
  mode?: string;
  token_hash?: string;
  type?: string;
};

export default async function SetInitialPasswordPage({ searchParams }: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const tokenHash = params.token_hash?.trim() ?? "";
  const validActionType =
    (params.mode === "recovery" && params.type === "recovery")
    || (params.mode === "invite" && params.type === "invite");
  const hasActionToken = validActionType && tokenHash.length >= 10 && tokenHash.length <= 512;

  // Invite and recovery hashes are redeemed only after explicit form submission.
  if ((params.mode === "recovery" || params.mode === "invite") && params.token_hash && !hasActionToken) {
    redirect(params.mode === "recovery"
      ? "/login/recuperar-senha?error=link-invalido"
      : "/login?error=convite-invalido");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const isRecovery = params.mode === "recovery";
  const isInvite = params.mode === "invite";
  const isFirst = user?.app_metadata?.force_password_change === true;

  // Ordinary recovery can start from any browser/device without an existing session.
  if (!hasActionToken && !user) redirect("/login");
  if (!hasActionToken && !isFirst && !isRecovery && !isInvite) redirect("/app");

  const isOnboarding = isFirst || isInvite;
  const errorMessage = params.error === "senha"
    ? "As senhas devem ser iguais e conter entre 8 e 72 caracteres."
    : params.error === "admin-config"
      ? "A configuração administrativa está indisponível. Procure a equipe de TI."
      : params.error
        ? "Não foi possível atualizar a senha. Tente novamente."
        : null;

  return (
    <main className="auth-panel" style={{ minHeight: "100vh" }}>
      <section className="auth-card">
        <span className="auth-eyebrow">{isRecovery ? "Recuperação de acesso" : "Primeiro acesso"}</span>
        <h2>{isRecovery ? "Defina uma nova senha" : "Crie sua senha pessoal"}</h2>
        <p className="auth-subtitle">{isOnboarding
          ? "Seu acesso inicial foi validado. Escolha uma senha pessoal com pelo menos 8 caracteres."
          : "Crie uma nova senha com pelo menos 8 caracteres para recuperar o acesso à conta corporativa."}</p>
        {errorMessage && <p className="notice" role="alert">{errorMessage}</p>}
        <form action={setInitialPassword}>
          {hasActionToken && <>
            <input type="hidden" name="token_hash" value={tokenHash} />
            <input type="hidden" name="token_type" value={params.type} />
          </>}
          <div className="field">
            <label htmlFor="password">Nova senha</label>
            <input id="password" name="password" type="password" minLength={8} maxLength={72} autoComplete="new-password" required />
          </div>
          <div className="field">
            <label htmlFor="confirmation">Confirme a senha</label>
            <input id="confirmation" name="confirmation" type="password" minLength={8} maxLength={72} autoComplete="new-password" required />
          </div>
          <button className="primary-button" type="submit">Salvar senha e entrar</button>
        </form>
      </section>
    </main>
  );
}
