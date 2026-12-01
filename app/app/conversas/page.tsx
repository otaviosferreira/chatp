import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { startDirectConversation } from "./actions";
import { ConversationInbox } from "./conversation-inbox";
import { NewGroupForm } from "./new-group-form";
import { NewConversationForm } from "./new-conversation-form";
import { AccessibilityPanel } from "./accessibility-panel";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  q?: string;
  error?: string;
  mpage?: string;
  epage?: string;
  gpage?: string;
}>;

const PAGE_SIZE = 20;

type ConversationSummary = {
  conversation_id: string;
  kind: string;
  title: string | null;
  created_at: string;
  display_title: string;
  subtitle: string;
  last_message_body: string | null;
  last_message_at: string | null;
  unread_count: number | string | null;
};

type ConversationCard = {
  id: string;
  kind: string;
  created_at: string;
  displayTitle: string;
  subtitle: string;
  lastMessage: { body: string; created_at: string } | null;
  unread: number;
};

type MessageSearchRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

type EmployeeSearchRow = {
  id: string;
  full_name: string;
  email: string;
  department: string | null;
};

type GroupSearchRow = {
  id: string;
  title: string | null;
  created_at: string;
};

const errorMessages: Record<string, string> = {
  destinatario: "Selecione um funcionário para iniciar a conversa.",
  conversa: "Não foi possível iniciar a conversa. Confira se o funcionário está ativo.",
  grupo: "Informe um nome e selecione pelo menos um participante ativo.",
};

function highlightMatch(value: string, term: string): ReactNode {
  if (!term) return value;
  const source = value.toLocaleLowerCase();
  const needle = term.toLocaleLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let match = source.indexOf(needle);
  while (match !== -1) {
    if (match > cursor) parts.push(value.slice(cursor, match));
    parts.push(<mark key={match}>{value.slice(match, match + term.length)}</mark>);
    cursor = match + term.length;
    match = source.indexOf(needle, cursor);
  }
  if (cursor === 0) return value;
  if (cursor < value.length) parts.push(value.slice(cursor));
  return parts;
}

function parsePage(value?: string) {
  return Math.max(1, Math.min(10000, Number.parseInt(value ?? "1", 10) || 1));
}

export default async function ConversationsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles")
    .select("full_name,role,status").eq("id", user.id).maybeSingle();
  if (!profile || profile.status !== "active") redirect("/login?reason=inactive");

  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 120);
  const messagePage = parsePage(params.mpage);
  const employeePage = parsePage(params.epage);
  const groupPage = parsePage(params.gpage);

  const [{ data: employees }, { data: summaries, error: summaryError }] = await Promise.all([
    supabase.from("profiles")
      .select("id,full_name,email,department")
      .eq("status", "active")
      .neq("id", user.id)
      .order("full_name", { ascending: true })
      .limit(1000),
    supabase.rpc("get_my_conversation_summaries"),
  ]);

  const typedSummaries = (summaries ?? []) as ConversationSummary[];
  const conversationCards: ConversationCard[] = typedSummaries.map((summary) => ({
    id: summary.conversation_id,
    kind: summary.kind,
    created_at: summary.created_at,
    displayTitle: summary.display_title,
    subtitle: summary.subtitle,
    lastMessage: summary.last_message_at
      ? { body: summary.last_message_body ?? "", created_at: summary.last_message_at }
      : null,
    unread: Number(summary.unread_count ?? 0),
  }));

  const safeSearchTerm = query.replace(/[^a-zA-Z0-9À-ÿ@.\s-]/g, " ").trim();
  const shouldSearch = query.length >= 2 && safeSearchTerm.length >= 2;

  const [
    messageSearch,
    employeeSearch,
    groupSearch,
  ] = shouldSearch
    ? await Promise.all([
        supabase.from("messages")
          .select("id,conversation_id,sender_id,body,created_at", { count: "exact" })
          .textSearch("body", safeSearchTerm, { config: "portuguese", type: "websearch" })
          .order("created_at", { ascending: false })
          .range((messagePage - 1) * PAGE_SIZE, messagePage * PAGE_SIZE - 1),
        supabase.from("profiles")
          .select("id,full_name,email,department", { count: "exact" })
          .eq("status", "active")
          .neq("id", user.id)
          .or(`full_name.ilike.%${safeSearchTerm}%,email.ilike.%${safeSearchTerm}%,department.ilike.%${safeSearchTerm}%`)
          .order("full_name", { ascending: true })
          .range((employeePage - 1) * PAGE_SIZE, employeePage * PAGE_SIZE - 1),
        supabase.from("conversations")
          .select("id,title,created_at", { count: "exact" })
          .eq("kind", "group")
          .ilike("title", `%${safeSearchTerm}%`)
          .order("created_at", { ascending: false })
          .range((groupPage - 1) * PAGE_SIZE, groupPage * PAGE_SIZE - 1),
      ])
    : [
        { data: [], count: 0, error: null },
        { data: [], count: 0, error: null },
        { data: [], count: 0, error: null },
      ];

  const searchError = Boolean(messageSearch.error || employeeSearch.error || groupSearch.error);
  const searchResults = (messageSearch.data ?? []) as MessageSearchRow[];
  const searchEmployees = (employeeSearch.data ?? []) as EmployeeSearchRow[];
  const searchGroups = (groupSearch.data ?? []) as GroupSearchRow[];
  const messagePages = Math.max(1, Math.ceil((messageSearch.count ?? 0) / PAGE_SIZE));
  const employeePages = Math.max(1, Math.ceil((employeeSearch.count ?? 0) / PAGE_SIZE));
  const groupPages = Math.max(1, Math.ceil((groupSearch.count ?? 0) / PAGE_SIZE));
  const titleById = new Map<string, string>(conversationCards.map((item) => [item.id, item.displayTitle]));

  function searchPageHref(key: "mpage" | "epage" | "gpage", nextPage: number) {
    const next = new URLSearchParams();
    next.set("q", query);
    if (key !== "mpage" && messagePage > 1) next.set("mpage", String(messagePage));
    if (key !== "epage" && employeePage > 1) next.set("epage", String(employeePage));
    if (key !== "gpage" && groupPage > 1) next.set("gpage", String(groupPage));
    if (nextPage > 1) next.set(key, String(nextPage));
    return `/app/conversas?${next.toString()}`;
  }


  return (
    <main id="fechar-paineis" className="app-shell chat-app-shell">
      <header className="app-header wa-app-header">
        <div className="brand-mark"><span className="brand-image-wordmark" role="img" aria-label="Kalunga" /><span className="brand-product">ChatP</span></div>
        <div className="wa-account-actions">
          <form action={signOut}><button className="secondary-button" type="submit">Sair</button></form>
        </div>
      </header>

      <div className="wa-layout">
        <div>
          <ConversationInbox
            key={query}
            conversations={conversationCards}
            isAdmin={profile.role === "it_admin"}
            currentUserId={user.id}
            query={query}
          />
          {summaryError && <p className="notice" role="alert">Não foi possível atualizar a caixa de entrada. Atualize a página e tente novamente.</p>}
          {shouldSearch && (
            <section className="wa-search-results" aria-live="polite">
              <h2>Resultados para “{query}”</h2>
              {searchError && <p className="notice" role="alert">Algumas categorias não puderam ser pesquisadas. Tente novamente.</p>}

              <section>
                <h3>Conversas individuais ({conversationCards.filter((item) => item.kind !== "group" && item.displayTitle.toLocaleLowerCase().includes(query.toLocaleLowerCase())).length})</h3>
                {conversationCards.filter((item) => item.kind !== "group" && item.displayTitle.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map((conversation) => (
                  <Link className="chat-search-result" href={`/app/conversas/${conversation.id}`} key={conversation.id}>
                    <strong>{highlightMatch(conversation.displayTitle, query)}</strong>
                    <small>Conversa individual</small>
                  </Link>
                ))}
              </section>

              <section>
                <h3>Funcionários ({employeeSearch.count ?? 0})</h3>
                {searchEmployees.map((employee) => (
                  <form action={startDirectConversation} key={employee.id} className="employee-chat-row">
                    <input type="hidden" name="other_user_id" value={employee.id} />
                    <span><strong>{highlightMatch(employee.full_name, query)}</strong><small>{employee.department || employee.email}</small></span>
                    <button className="secondary-action" type="submit">Conversar</button>
                  </form>
                ))}
                {searchEmployees.length === 0 && <p className="muted">Nenhum funcionário encontrado nesta página.</p>}
                {employeePages > 1 && (
                  <nav className="search-pagination" aria-label="Paginação de funcionários">
                    <span className="muted">Página {employeePage} de {employeePages}</span>
                    <div>
                      {employeePage > 1 && <Link className="secondary-link" href={searchPageHref("epage", employeePage - 1)}>Anterior</Link>}
                      {employeePage < employeePages && <Link className="secondary-link" href={searchPageHref("epage", employeePage + 1)}>Próxima</Link>}
                    </div>
                  </nav>
                )}
              </section>

              <section>
                <h3>Grupos ({groupSearch.count ?? 0})</h3>
                {searchGroups.map((group) => (
                  <Link className="chat-search-result" href={`/app/conversas/${group.id}`} key={group.id}>
                    <strong>{highlightMatch(group.title || "Grupo sem nome", query)}</strong>
                    <small>Grupo · {new Date(group.created_at).toLocaleDateString("pt-BR")}</small>
                  </Link>
                ))}
                {searchGroups.length === 0 && <p className="muted">Nenhum grupo encontrado nesta página.</p>}
                {groupPages > 1 && (
                  <nav className="search-pagination" aria-label="Paginação de grupos">
                    <span className="muted">Página {groupPage} de {groupPages}</span>
                    <div>
                      {groupPage > 1 && <Link className="secondary-link" href={searchPageHref("gpage", groupPage - 1)}>Anterior</Link>}
                      {groupPage < groupPages && <Link className="secondary-link" href={searchPageHref("gpage", groupPage + 1)}>Próxima</Link>}
                    </div>
                  </nav>
                )}
              </section>

              <section>
                <h3>Mensagens ({messageSearch.count ?? 0})</h3>
                {!searchError && searchResults.length === 0 && <p className="muted">Nenhuma mensagem encontrada nas conversas acessíveis.</p>}
                {searchResults.map((message) => (
                  <Link className="chat-search-result" href={`/app/conversas/${message.conversation_id}`} key={message.id}>
                    <strong>{titleById.get(message.conversation_id) || "Conversa"}</strong>
                    <span>{highlightMatch(message.body, query)}</span>
                    <small>{new Date(message.created_at).toLocaleString("pt-BR")}</small>
                  </Link>
                ))}
                {messagePages > 1 && (
                  <nav className="search-pagination" aria-label="Paginação de mensagens">
                    <span className="muted">Página {messagePage} de {messagePages}</span>
                    <div>
                      {messagePage > 1 && <Link className="secondary-link" href={searchPageHref("mpage", messagePage - 1)}>Anterior</Link>}
                      {messagePage < messagePages && <Link className="secondary-link" href={searchPageHref("mpage", messagePage + 1)}>Próxima</Link>}
                    </div>
                  </nav>
                )}
              </section>
            </section>
          )}
        </div>

        <aside className="wa-new-conversation" id="nova-conversa" aria-label="Iniciar nova conversa">
          <div className="wa-new-conversation-heading">
            <h2>Nova conversa</h2>
            <a className="wa-modal-close" href="#fechar-paineis" aria-label="Fechar">×</a>
          </div>
          <p>Selecione um funcionário para iniciar uma conversa individual.</p>
          <NewConversationForm employees={employees ?? []} />
        </aside>
      </div>
      <aside className="wa-new-group" id="novo-grupo" aria-label="Adicionar pessoas ao grupo">
        <div className="wa-new-conversation-heading">
          <a className="wa-modal-back" href="#nova-conversa" aria-label="Voltar">‹</a>
          <h2>Adicionar pessoas ao grupo</h2>
          <a className="wa-modal-close" href="#fechar-paineis" aria-label="Fechar">×</a>
        </div>
        <NewGroupForm employees={employees ?? []} />
      </aside>
      <AccessibilityPanel />
      {params.error && <p className="notice wa-error" role="alert">{errorMessages[params.error] || "Não foi possível concluir a operação."}</p>}
    </main>
  );
}
