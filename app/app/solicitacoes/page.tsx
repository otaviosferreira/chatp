import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAccessRequest } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ success?: string; error?: string }>;

const typeLabels: Record<string, string> = {
  formal_disclosure: "Solicitação formal de divulgação",
  audit_access: "Acesso para auditoria",
  other: "Outra solicitação",
};

const statusLabels: Record<string, string> = {
  pending: "Pendente",
  under_review: "Em análise",
  approved: "Aprovada",
  rejected: "Rejeitada",
  completed: "Concluída",
};

const statusClasses: Record<string, string> = {
  pending: "request-status pending",
  under_review: "request-status review",
  approved: "request-status approved",
  rejected: "request-status rejected",
  completed: "request-status completed",
};

export default async function AccessRequestsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles")
    .select("full_name,status").eq("id", user.id).maybeSingle();
  if (!profile || profile.status !== "active") redirect("/login?reason=inactive");

  const [{ data: requests, error }, params] = await Promise.all([
    supabase.from("access_requests")
      .select("id,request_type,reference_number,justification,status,notified_company_at,opened_at,completed_at,created_at")
      .eq("requester_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    searchParams,
  ]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <div className="brand-mark"><span className="brand-image-wordmark" role="img" aria-label="Kalunga" /><span className="brand-product">ChatP</span></div>
          <p className="admin-header-subtitle">Solicitações formais</p>
        </div>
        <Link className="secondary-link" href="/app/conversas">Voltar às conversas</Link>
      </header>
      <section className="admin-main">
        <div className="admin-heading">
          <div>
            <span className="auth-eyebrow">Governança e privacidade</span>
            <h1>Solicitações formais</h1>
            <p className="muted">Registre pedidos que precisam de análise e acompanhamento da equipe responsável.</p>
          </div>
          <span className="admin-count">{requests?.length ?? 0} solicitações</span>
        </div>

        {params.success === "1" && <p className="success-notice" role="status">Solicitação registrada. Você poderá acompanhar o andamento nesta página.</p>}
        {params.error === "validation" && <p className="notice" role="alert">Confira o tipo, a referência e a justificativa. A justificativa deve ter entre 10 e 4.000 caracteres.</p>}
        {params.error === "rate" && <p className="notice" role="alert">O limite de solicitações foi atingido. Tente novamente mais tarde.</p>}
        {params.error === "save" && <p className="notice" role="alert">Não foi possível registrar a solicitação. Atualize a página e tente novamente.</p>}

        <section className="admin-card">
          <h2>Abrir solicitação</h2>
          <form action={createAccessRequest} className="admin-form access-request-form">
            <label>Tipo de solicitação
              <select name="request_type" required defaultValue="">
                <option value="" disabled>Selecione</option>
                <option value="formal_disclosure">Solicitação formal de divulgação</option>
                <option value="audit_access">Acesso para auditoria</option>
                <option value="other">Outra solicitação</option>
              </select>
            </label>
            <label>Número de referência (opcional)
              <input name="reference_number" maxLength={120} placeholder="Protocolo ou referência formal" />
            </label>
            <label>Justificativa
              <textarea name="justification" required minLength={10} maxLength={4000} rows={5} placeholder="Descreva o motivo, o escopo e as informações necessárias." />
            </label>
            <button className="primary-button admin-submit" type="submit">Registrar solicitação</button>
          </form>
          <p className="admin-footnote">Registre apenas as informações necessárias. A abertura do pedido não garante que autoridades, provedores ou terceiros sempre notificarão a empresa; ordens sigilosas e restrições legais podem impedir aviso prévio. O procedimento institucional deve ser definido com TI e jurídico.</p>
        </section>

        <section className="admin-card">
          <h2>Minhas solicitações</h2>
          {error && <p className="notice" role="alert">Não foi possível carregar as solicitações.</p>}
          {!error && (!requests || requests.length === 0) && <p className="muted">Você ainda não abriu solicitações.</p>}
          <div className="access-request-list">
            {(requests ?? []).map((request) => (
              <article className="access-request-card" key={request.id}>
                <div className="access-request-heading">
                  <div>
                    <strong>{typeLabels[request.request_type] ?? "Solicitação"}</strong>
                    <small>{new Date(request.created_at).toLocaleString("pt-BR")}</small>
                  </div>
                  <span className={statusClasses[request.status] ?? "request-status"}>{statusLabels[request.status] ?? request.status}</span>
                </div>
                {request.reference_number && <p><strong>Referência:</strong> {request.reference_number}</p>}
                <p className="access-request-justification">{request.justification}</p>
                <div className="access-request-meta">
                  {request.opened_at && <span>Em análise desde {new Date(request.opened_at).toLocaleString("pt-BR")}</span>}
                  {request.notified_company_at && <span>Notificação à empresa registrada em {new Date(request.notified_company_at).toLocaleString("pt-BR")}</span>}
                  {request.completed_at && <span>Concluída em {new Date(request.completed_at).toLocaleString("pt-BR")}</span>}
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
