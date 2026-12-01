-- ChatP — fonte reproduzivel dos hardenings adicionados na checklist da Etapa 6.
-- Idempotente para reconciliar o historico do banco de desenvolvimento.
-- Nao insere usuarios, conversas, mensagens nem arquivos de teste.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create table if not exists private.rate_limit_hits (
  user_id uuid not null,
  scope text not null,
  occurred_at timestamptz not null default pg_catalog.now()
);

alter table private.rate_limit_hits enable row level security;
revoke all on table private.rate_limit_hits from public, anon, authenticated, service_role;
create index if not exists rate_limit_hits_user_scope_time_idx
  on private.rate_limit_hits (user_id, scope, occurred_at desc);

create or replace function private.consume_rate_limit(
  p_scope text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_count integer;
  v_now timestamptz := pg_catalog.now();
begin
  if v_user_id is null
     or p_scope is null
     or pg_catalog.length(p_scope) < 1
     or pg_catalog.length(p_scope) > 48
     or p_limit is null
     or p_limit < 1
     or p_limit > 1000
     or p_window_seconds is null
     or p_window_seconds < 1
     or p_window_seconds > 86400 then
    return false;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || p_scope, 0)
  );

  delete from private.rate_limit_hits
  where user_id = v_user_id
    and scope = p_scope
    and occurred_at < v_now - interval '1 day';

  select pg_catalog.count(*)::integer
    into v_count
  from private.rate_limit_hits
  where user_id = v_user_id
    and scope = p_scope
    and occurred_at >= v_now - (p_window_seconds * interval '1 second');

  if v_count >= p_limit then
    return false;
  end if;

  insert into private.rate_limit_hits(user_id, scope, occurred_at)
  values (v_user_id, p_scope, v_now);

  return true;
end;
$function$;

revoke all on function private.consume_rate_limit(text, integer, integer) from public, anon, authenticated, service_role;
grant execute on function private.consume_rate_limit(text, integer, integer) to authenticated;

alter table public.attachments
  add column if not exists scan_status text not null default 'pending',
  add column if not exists scanned_at timestamptz,
  add column if not exists scan_engine text;

do $constraints$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.attachments'::regclass
      and conname = 'attachments_scan_status_check'
  ) then
    alter table public.attachments
      add constraint attachments_scan_status_check
      check (scan_status in ('pending', 'clean', 'infected', 'error'));
  end if;
end;
$constraints$;

alter table public.attachments enable row level security;
create index if not exists attachments_scan_status_created_idx
  on public.attachments (scan_status, created_at desc);
create index if not exists message_receipts_unread_user_idx
  on public.message_receipts (user_id, message_id)
  where read_at is null;

-- O scanner server-side precisa ler metadados e atualizar somente os campos
-- de resultado do scan; nao deve editar remetente, caminho, nome ou tamanho.
grant select on public.attachments to service_role;
revoke update on public.attachments from service_role;
grant update (scan_status, scanned_at, scan_engine)
  on public.attachments to service_role;
revoke insert, delete on public.attachments from service_role;

drop policy if exists chat_attachments_upload_member on storage.objects;
create policy chat_attachments_upload_member
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'chat-attachments'
  and (select private.is_active_employee())
  and cardinality(storage.foldername(name)) = 2
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then (
      (select private.is_conversation_member(((storage.foldername(name))[1])::uuid))
      and (select private.consume_rate_limit('attachment_upload', 15, 3600))
    )
    else false
  end
);

drop policy if exists chat_attachments_read_member on storage.objects;
create policy chat_attachments_read_member
on storage.objects
for select
to authenticated
using (
  bucket_id = 'chat-attachments'
  and (select private.is_active_employee())
  and exists (
    select 1
    from public.attachments a
    where a.bucket_id = storage.objects.bucket_id
      and a.object_path = storage.objects.name
      and a.scan_status = 'clean'
      and (select private.is_conversation_member(a.conversation_id))
  )
);

create or replace function public.get_my_conversation_summaries()
returns table (
  conversation_id uuid,
  kind text,
  title text,
  created_at timestamptz,
  display_title text,
  subtitle text,
  last_message_body text,
  last_message_at timestamptz,
  unread_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    c.id,
    c.kind,
    c.title,
    c.created_at,
    case when c.kind = 'group'
      then coalesce(c.title, 'Grupo sem nome')
      else coalesce((
        select p.full_name
        from public.conversation_members other_member
        join public.profiles p on p.id = other_member.user_id
        where other_member.conversation_id = c.id
          and other_member.user_id <> (select auth.uid())
          and other_member.left_at is null
        order by other_member.joined_at asc
        limit 1
      ), 'Conversa individual')
    end as display_title,
    case when c.kind = 'group'
      then coalesce((
        select pg_catalog.count(*)::text || ' participantes'
        from public.conversation_members cm
        where cm.conversation_id = c.id and cm.left_at is null
      ), 'Grupo')
      else 'Conversa individual'
    end as subtitle,
    latest.body,
    latest.created_at,
    coalesce(unread.unread_count, 0)::bigint
  from public.conversations c
  join public.conversation_members mine
    on mine.conversation_id = c.id
   and mine.user_id = (select auth.uid())
   and mine.left_at is null
  left join lateral (
    select m.body, m.created_at
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc, m.id desc
    limit 1
  ) latest on true
  left join lateral (
    select pg_catalog.count(*)::bigint as unread_count
    from public.message_receipts mr
    join public.messages m on m.id = mr.message_id
    where mr.user_id = (select auth.uid())
      and mr.read_at is null
      and m.conversation_id = c.id
  ) unread on true
  where c.archived_at is null
    and (select private.is_active_employee())
  order by coalesce(latest.created_at, c.created_at) desc;
$function$;

revoke all on function public.get_my_conversation_summaries() from public, anon;
grant execute on function public.get_my_conversation_summaries() to authenticated;

do $publication$
begin
  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'attachments'
  ) then
    alter publication supabase_realtime add table public.attachments;
  end if;
end;
$publication$;

comment on table private.rate_limit_hits is
  'Contadores internos de limite de upload; nao expostos ao Data API.';
comment on function private.consume_rate_limit(text, integer, integer) is
  'Rate limit por funcionario e escopo, com advisory lock e sem leitura direta da tabela pelo cliente.';
comment on function public.get_my_conversation_summaries() is
  'Resumo somente das conversas do usuario ativo, incluindo ultima mensagem e contagem integral de nao lidas.';
