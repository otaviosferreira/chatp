import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="auth-shell">
      <section className="auth-brand" aria-label="ChatP Kalunga">
        <div className="brand-mark"><span className="brand-image-wordmark brand-image-wordmark-large" role="img" aria-label="Kalunga" /></div>
        <div className="brand-copy">
          <h1>Conexão segura. Comunicação interna.</h1>
          <p>Um espaço privado para aproximar equipes, compartilhar informações e manter a comunicação da Kalunga organizada.</p>
        </div>
        <div className="brand-foot">Ambiente corporativo privado · Acesso monitorado</div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <span className="auth-eyebrow">Portal corporativo</span>
          <h2>Acesse sua conta</h2>
          <p className="auth-subtitle">Entre com as credenciais fornecidas pela equipe de TI.</p>
          {params.reason === "inactive" ? (
            <p className="notice" role="alert">Esta conta não está ativa ou não possui perfil corporativo autorizado. Procure a equipe de TI.</p>
          ) : null}
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
