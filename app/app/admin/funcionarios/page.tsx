import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clearInviteLink, clearRecoveryLink, generatePasswordRecoveryLink, inviteEmployee, updateEmployee } from "./actions";
import { isMicrosoftGraphConfigured } from "@/lib/email/microsoft-graph";
import { InviteLinkActions } from "./invite-link-actions";
import { isMicrosoftGraphConfigured } from "@/lib/email/microsoft-graph";
import { AdminNavigation } from "../admin-navigation";

export const dynamic = "force-dynamic";
type SearchParams = Promise<{ success?: string; error?: string }>;

const messages: Record<string, string> = {
  nome: "Informe um nome válido.",
  dominio: "Use um e-mail do domínio corporativo autorizado.",
  convite: "Não foi possível criar o convite inicial. Consulte os registros de Auth do Supabase.",
  credencial: "A conta foi criada, mas não foi possível habilitar o primeiro acesso. Verifique o Supabase Auth.",
  recuperacao: "Não foi possível gerar o link de recuperação. Verifique o cadastro e os registros de Auth.",
  "conta-desativada": "Não é possível gerar recuperação para uma conta desativada. Reative o acesso primeiro.",
  "email-existente": "Este endereço já possui uma conta no Supabase Auth. Verifique o diretório ou utilize outro endereço corporativo.",
  perfil: "O cadastro não foi concluído porque o perfil não pôde ser criado.",
  dados: "Confira os dados informados.",
  "propria-conta": "Não é permitido desativar ou rebaixar sua própria conta administrativa.",
  "nao-encontrado": "Funcionário não encontrado.",
  "ultimo-admin": "A operação bloquearia o último administrador ativo.",
  atualizacao: "Não foi possível atualizar o cadastro.",
  config: "Não foi possível identificar a URL pública do ChatP.",
  secret: "A chave administrativa do Supabase ainda não está configurada na Vercel. A TI deve adicionar SUPABASE_SECRET_KEY como variável secreta do servidor.",
  "email-envio": "O Microsoft 365 não confirmou o envio. Um link individual foi preservado nesta tela para encaminhamento manual seguro.",
  "graph-config": "O envio pelo Microsoft 365 ainda não está configurado. Confira as variáveis MS365_* no ambiente Preview.",
  "email-envio": "O cadastro foi realizado, mas o Microsoft 365 não confirmou o envio. Confira a configuração do Graph e tente reenviar as instruções.",

};

export default async function EmployeesAdminPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: currentProfile } = await supabase.from("profiles").select("role,status").eq("id", user.id).maybeSingle();
  if (!currentProfile || currentProfile.status !== "active" || currentProfile.role !== "it_admin") redirect("/app?error=forbidden");

  const { data: employees, error } = await supabase.from("profiles")
    .select("id,full_name,email,department,role,status,created_at").order("full_name", { ascending: true });
  const params = await searchParams;
  const cookieStore = await cookies();
  const recoveryLink = cookieStore.get("chatp_admin_recovery_link")?.value;
  const inviteLink = cookieStore.get("chatp_admin_invite_link")?.value;

  return (
    <main className="app-shell">
      <header className="app-header">
        <div><div className="brand-mark"><span className="brand-symbol" aria-hidden="true">C</span> CALUNGA · ChatP</div><p className="admin-header-subtitle">Administração de funcionários</p></div>
        <nav className="admin-nav" aria-label="Navegação administrativa">
          <Link href="/app/admin/funcionarios" aria-current="page">Funcionários</Link>
          <Link href="/app/admin/auditoria">Auditoria</Link>
          <Link href="/app/admin/configuracoes">Configurações</Link>
          <Link href="/app">Início</Link>
        </nav>
      </header>
      <section className="admin-main">
        <AdminNavigation active="funcionarios" />
        <div className="admin-heading">
          <div><span className="auth-eyebrow">Painel de TI</span><h1>Funcionários e acessos</h1><p className="muted">Cadastre funcionários, atualize permissões e bloqueie acessos sem apagar o histórico.</p></div>
          <span className="admin-count">{employees?.length ?? 0} cadastros</span>
        </div>
        {params.success === "convite-email" && <p className="success-notice">Funcionário cadastrado e link individual de primeiro acesso enviado pelo Microsoft 365.</p>}
        {params.success === "convite-manual" && <p className="success-notice">Funcionário cadastrado. Copie o link individual abaixo e encaminhe por um canal corporativo autorizado.</p>}
        {params.success === "recuperacao-email" && <p className="success-notice">Link individual de recuperação enviado pelo Microsoft 365.</p>}
        {params.success === "instrucoes-enviadas" && <p className="success-notice">Instruções de acesso enviadas ao funcionário por Microsoft 365.</p>}
        {params.success === "atualizado" && <p className="success-notice">Cadastro atualizado e alteração registrada na auditoria.</p>}
        {params.success === "recuperacao" && <p className="success-notice">Link de recuperação gerado. Encaminhe-o diretamente ao funcionário por um canal corporativo autorizado.</p>}
        {params.error && <p className="notice">{messages[params.error] || "Não foi possível concluir a operação."}</p>}

        {inviteLink && (
          <section className="admin-card" aria-labelledby="invite-link-title">
            <h2 id="invite-link-title">Link individual de primeiro acesso</h2>
            <p className="muted">Encaminhe apenas ao funcionário cadastrado, por um canal corporativo autorizado. O link é individual e de uso único.</p>
            <InviteLinkActions inviteLink={inviteLink} purpose="first-access" />
            <form action={clearInviteLink}><button className="secondary-action" type="submit">Ocultar e descartar link desta tela</button></form>
            <p className="admin-footnote">O link fica disponível na sessão administrativa por até 10 minutos. Depois de abrir, o funcionário deverá escolher sua própria senha.</p>
          </section>
        )}

        {recoveryLink && (
          <section className="admin-card" aria-labelledby="recovery-link-title">
            <h2 id="recovery-link-title">Link de recuperação de senha</h2>
            <p className="muted">Encaminhe individualmente ao funcionário por um canal corporativo autorizado.</p>
            <p><a className="secondary-link" href={recoveryLink} target="_blank" rel="noreferrer">Abrir link de recuperação</a></p>
            <InviteLinkActions inviteLink={recoveryLink} purpose="password-recovery" />
            <form action={clearRecoveryLink}><button className="secondary-action" type="submit">Ocultar e descartar link desta tela</button></form>
            <p className="admin-footnote">O link fica disponível nesta sessão administrativa por até 10 minutos. A validade do token é controlada pelo Supabase Auth.</p>
          </section>
        )}

        <section className="admin-card">
          <h2>Adicionar funcionário</h2>
          <p className="muted">A conta de demonstração é criada com senha temporária e troca obrigatória no primeiro login. Quando o Microsoft Graph estiver configurado, as instruções são enviadas pelo Microsoft 365; sem essa configuração, a TI recebe a confirmação para encaminhamento manual.</p>
          <form action={inviteEmployee} className="admin-form">
            <label>Nome completo<input name="full_name" required minLength={2} maxLength={160} /></label>
            <label>E-mail corporativo<input name="email" type="email" required placeholder="nome@ulife.com.br" /></label>
            <label>Departamento<input name="department" maxLength={120} /></label>
            <button className="primary-button admin-submit" type="submit">Cadastrar funcionário</button>
          </form>
          <p className="admin-footnote">A senha não é pré-definida nem enviada pela TI: o funcionário escolhe a própria senha depois de validar o link individual de primeiro acesso.</p>
        </section>

        <section className="admin-card">
          <div className="section-title-row"><h2>Diretório administrativo</h2><span className="muted">Acesso restrito à TI</span></div>
          {error ? <p className="notice">Não foi possível carregar os funcionários.</p> : (
            <div className="employee-list">
              {(employees ?? []).map((employee) => (
                <form action={updateEmployee} className="employee-row" key={employee.id}>
                  <input type="hidden" name="user_id" value={employee.id} />
                  <div className="employee-identity"><strong>{employee.full_name}</strong><span>{employee.email}</span><small>{employee.status === "active" ? "Acesso ativo" : "Acesso bloqueado"}</small></div>
                  <label>Nome<input name="full_name" defaultValue={employee.full_name} required minLength={2} maxLength={160} /></label>
                  <label>Departamento<input name="department" defaultValue={employee.department ?? ""} maxLength={120} /></label>
                  <label>Perfil<select name="role" defaultValue={employee.role}><option value="employee">Funcionário</option><option value="it_admin">Administrador de TI</option></select></label>
                  <label>Status<select name="status" defaultValue={employee.status}><option value="active">Ativo</option><option value="disabled">Desativado</option></select></label>
                  <div className="employee-actions">
                    <button className="secondary-action" type="submit">Salvar alterações</button>
                    {employee.status === "active" && <button className="secondary-action" type="submit" formAction={generatePasswordRecoveryLink}>Gerar recuperação</button>}

                  </div>
                </form>
              ))}
              {(!employees || employees.length === 0) && <p className="muted">Nenhum funcionário cadastrado.</p>}
            </div>
          )}
        </section>
        <p className="admin-footnote">Contas e históricos não são excluídos. A desativação bloqueia o acesso aos recursos; todas as alterações administrativas são registradas.</p>
      </section>
    </main>
  );
}
