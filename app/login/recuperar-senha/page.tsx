import Link from "next/link";
import { RecoveryForm } from "./recovery-form";

export default async function PasswordRecoveryPage({ searchParams }: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const params = await searchParams;
  const errorMessage = params.error === "email"
    ? "Informe um endereço de e-mail válido."
    : params.error === "config"
      ? "A recuperação ainda não está configurada para este ambiente. Procure o suporte do sistema."
      : params.error === "envio"
        ? "Não foi possível iniciar a recuperação agora. Tente novamente mais tarde."
        : params.error === "link-expirado"
          ? "Este link já foi utilizado ou expirou. Solicite um novo link de recuperação."
          : params.error === "link-invalido"
            ? "O link de recuperação é inválido. Solicite um novo link."
            : null;

  return (
    <main className="auth-panel" style={{ minHeight: "100vh" }}>
      <section className="auth-card">
        <span className="auth-eyebrow">Recuperação de acesso</span>
        <h2>Esqueceu sua senha?</h2>
        <p className="auth-subtitle">
          Informe seu e-mail corporativo cadastrado. Se a conta existir, enviaremos um link individual para você criar uma nova senha, sem precisar solicitar à TI.
        </p>
        {params.sent === "1" && <p className="notice" role="status">Se o endereço estiver cadastrado, você receberá um link de recuperação. Verifique também a caixa de spam.</p>}
        {errorMessage && <p className="notice" role="alert">{errorMessage}</p>}
        <RecoveryForm />
        <p className="muted">O link é individual e temporário. Nunca compartilhe esse link. Depois de abri-lo, você poderá cadastrar sua nova senha.</p>
        <Link className="admin-entry-link" href="/login">Voltar para entrar</Link>
      </section>
    </main>
  );
}
