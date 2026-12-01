import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AdminNavigation } from "../admin-navigation";
import { recordCompanyNotification, updateAccessRequest } from "./actions";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ status?: string; page?: string; success?: string; error?: string }>;
const PAGE_SIZE = 20;
const typeLabels: Record<string, string> = {
  formal_disclosure: "Divulgação formal",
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

const transitions: Record<string, Array<{ value: string; label: string }>> = {
  pending: [{ value: "under_review", label: "Iniciar análise" }, { value: "approved", label: "Aprovar" }, { value: "rejected", label: "Rejeitar" }],
  under_review: [{ value: "approved", label: "Aprovar" }, { value: "rejected", label: "Rejeitar" }],
  approved: [{ value: "completed", label: "Marcar como concluída" }],
  rejected: [],
  completed: [],
};

export default async function AdminAccessRequestsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,status").eq("id", user.id).maybeSingle();
  if (!profile || profile.status !== "active" || profile.role !== "it_admin") redirect("/app");

  const params = await searchParams;
  const statusFilter = ["pending", "under_review", "approved", "rejected", "completed"].includes(params.status ?? "")
    ? params.status!
    : "";
  const page = Math.max(1, Math.min(10000, Number.parseInt(params.page ?? "1", 10) || 1));

  let query = supabase.from("access_requests")
    .select("id,requester_id,request_type,reference_number,justification,status,notified_company_at,opened_by,opened_at,completed_at,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (statusFilter) query = query.eq("status", statusFilter);

  const [{ data: requests, error, count }] = await Promise.all([query]);
  const requesterIds = [...new Set((requests ?? []).map((item) => item.requester_id))];
  const actorIds = [...new Set((requests ?? []).map((item) => item.opened_by).filter(Boolean))] as string[];
  const peopleIds = [...new Set([...requesterIds, ...actorIds])];
  const { data: people } = peopleIds.length
    ? await supabase.from("profiles").select("id,full_name,email").in("id", peopleIds)
    : { data: [] };
  const personNames = new Map((people ?? []).map((person) => [person.id, person.full_name]));
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function pageHref(next: number) {
    const q = new URLSearchParams();
    if (statusFilter) q.set("status", statusFilter);
    q.set("page", String(next));
    return `/app/admin/solicitacoes?${q.toString()}`;
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div><div className="brand-mark"><span className="brand-image-wordmark" role="img" aria-label="Kalunga" /><span className="brand-product">ChatP</span></div><p className="admin-header-subtitle">Painel de TI</p></div>
        <Link className="secondary-link" href="/app/admin">Voltar ao painel</Link>
      </header>
      <section className="admin-main">
        <AdminNavigation active="solicitacoes" />
        <div className="admin-heading">
          <div><span className="auth-eyebrow">Governança e privacidade</span><h1>Solicitações formais</h1><p className="muted">Acompanhe pedidos, registre a abertura de análise e documente quando a empresa foi notificada.</p></div>
          <span className="admin-count">{total} solicitações</span>
        </div>

        {params.success === "updated" && <p className="success-notice" role="status">Status atualizado e evento registrado na trilha de auditoria.</p>}
        {params.success === "notified" && <p className="success-notice" role="status">Data da notificação registrada.</p>}
        {params.error && <p className="notice" role="alert">
          {params.error === "transition" ? "A transição não é permitida. Atualize a página e confira o status." :
           params.error === "must-review" ? "Inicie a análise antes de registrar a notificação." :
           params.error === "already-notified" ? "A notificação já foi registrada e não pode ser alterada." :
           "Não foi possível concluir a operação. Confira os dados e tente novamente."}
        </p>}

        <section className="admin-card">
          <h2>Filtrar solicitações</h2>
          <form action="/app/admin/solicitacoes" method="get" className="audit-filters request-filters">
            <label>Status
              <select name="status" defaultValue={statusFilter}>
                <option value="">Todos</option>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <button className="primary-button" type="submit">Filtrar</button>
            <Link className="secondary-link" href="/app/admin/solicitacoes">Limpar</Link>
          </form>
        </section>

        <section className="admin-card">
          <h2>Fila de solicitações</h2>
          {error && <p className="notice" role="alert">Não foi possível carregar a fila.</p>}
          {!error && (!requests || requests.length === 0) && <p className="muted">Nenhuma solicitação encontrada.</p>}
          <div className="access-request-list">
            {(requests ?? []).map((request) => (
              <article className="access-request-card" key={request.id}>
                <div className="access-request-heading">
                  <div><strong>{typeLabels[request.request_type] ?? "Solicitação"}</strong><small>{new Date(request.created_at).toLocaleString("pt-BR")} · {personNames.get(request.requester_id) || "Funcionário"}</small></div>
                  <span className={`request-status ${request.status}`}>{statusLabels[request.status] ?? request.status}</span>
                </div>
                {request.reference_number && <p><strong>Referência:</strong> {request.reference_number}</p>}
                <p className="access-request-justification">{request.justification}</p>
                <div className="access-request-meta">
                  {request.opened_at && <span>Análise aberta por {personNames.get(request.opened_by) || "TI"} em {new Date(request.opened_at).toLocaleString("pt-BR")}</span>}
                  {request.notified_company_at && <span>Notificação à empresa registrada em {new Date(request.notified_company_at).toLocaleString("pt-BR")}</span>}
                  {request.completed_at && <span>Concluída em {new Date(request.completed_at).toLocaleString("pt-BR")}</span>}
                </div>
                <div className="access-request-actions">
                  {(transitions[request.status] ?? []).map((transition) => (
                    <form action={updateAccessRequest} key={transition.value}>
                      <input type="hidden" name="request_id" value={request.id} />
                      <input type="hidden" name="status" value={transition.value} />
                      <button className="secondary-action" type="submit">{transition.label}</button>
                    </form>
                  ))}
                  {request.opened_at && !request.notified_company_at && (
                    <form action={recordCompanyNotification}>
                      <input type="hidden" name="request_id" value={request.id} />
                      <button className="secondary-action" type="submit">Registrar notificação realizada</button>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="audit-pagination">
            <span className="muted">Página {page} de {pages}</span>
            <div>{page > 1 && <Link className="secondary-link" href={pageHref(page - 1)}>Anterior</Link>}{page < pages && <Link className="secondary-link" href={pageHref(page + 1)}>Próxima</Link>}</div>
          </div>
        </section>
      </section>
    </main>
  );
}
