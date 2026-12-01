-- Checklist automatizada estrutural — ChatP Etapas 1 a 6.
-- Somente leitura. Nao cria usuarios, mensagens, conversas ou arquivos.

do $check$
declare
  v_bucket record;
  v_function record;
  v_policy_count integer;
  v_missing_rls integer;
begin
  -- RLS on every public table.
  select count(*)::integer into v_missing_rls
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
    and not c.relrowsecurity;
  if v_missing_rls <> 0 then
    raise exception 'FAIL: % public tables without RLS', v_missing_rls;
  end if;

  -- No public buckets; document bucket must stay private with a strict allowlist.
  if exists (select 1 from storage.buckets where public is true) then
    raise exception 'FAIL: public Storage bucket exists';
  end if;

  select id, public, file_size_limit, allowed_mime_types
    into v_bucket
  from storage.buckets
  where id = 'chat-attachments';
  if not found or v_bucket.public is distinct from false then
    raise exception 'FAIL: chat-attachments bucket is missing or public';
  end if;
  if v_bucket.file_size_limit <> 10485760
     or cardinality(v_bucket.allowed_mime_types) <> 2
     or not (v_bucket.allowed_mime_types @> array['application/pdf', 'image/jpeg']::text[]) then
    raise exception 'FAIL: bucket must allow only PDF and JPEG and remain capped at 10 MB';
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'attachments'
      and column_name = 'scan_status' and column_default like '%pending%'
  ) then
    raise exception 'FAIL: attachment scan state missing or does not default to pending';
  end if;
  if not (select relrowsecurity from pg_catalog.pg_class where oid = 'public.attachments'::regclass) then
    raise exception 'FAIL: attachments RLS is disabled';
  end if;
  if not (select relrowsecurity from pg_catalog.pg_class where oid = 'private.rate_limit_hits'::regclass) then
    raise exception 'FAIL: rate limit table RLS is disabled';
  end if;
  if has_table_privilege('authenticated', 'private.rate_limit_hits', 'select')
     or has_table_privilege('anon', 'private.rate_limit_hits', 'select') then
    raise exception 'FAIL: client role can read rate-limit internals';
  end if;

  select count(*)::integer into v_policy_count
  from pg_catalog.pg_policies
  where schemaname = 'storage'
    and tablename = 'objects'
    and policyname in (
      'chat_attachments_upload_member',
      'chat_attachments_read_member',
      'chat_attachments_delete_uploader'
    )
    and roles = array['authenticated']::name[];
  if v_policy_count <> 3 then
    raise exception 'FAIL: Storage access policies missing or have incorrect roles';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'chat_attachments_read_member'
      and qual like '%scan_status%'
      and qual like '%clean%'
  ) then
    raise exception 'FAIL: Storage downloads are not restricted to clean attachments';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'chat_attachments_upload_member'
      and with_check like '%consume_rate_limit%'
  ) then
    raise exception 'FAIL: attachment uploads are not rate-limited';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'chat_attachments_read_member'
      and qual like '%mime_type%'
      and qual like '%image/jpeg%'
      and qual like '%application/pdf%'
  ) then
    raise exception 'FAIL: downloads do not restrict legacy attachments to PDF/JPEG';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.attachments'::regclass
      and tgname = 'attachments_enforce_file_type'
      and not tgisinternal
  ) then
    raise exception 'FAIL: attachment type trigger is missing';
  end if;

  -- The scanner service role can read metadata but can update only scan-result columns.
  if not has_table_privilege('service_role', 'public.attachments', 'select')
     or has_table_privilege('service_role', 'public.attachments', 'update')
     or has_table_privilege('service_role', 'public.attachments', 'insert')
     or has_table_privilege('service_role', 'public.attachments', 'delete')
     or not has_column_privilege('service_role', 'public.attachments', 'scan_status', 'UPDATE')
     or not has_column_privilege('service_role', 'public.attachments', 'scanned_at', 'UPDATE')
     or not has_column_privilege('service_role', 'public.attachments', 'scan_engine', 'UPDATE')
     or has_column_privilege('service_role', 'public.attachments', 'object_path', 'UPDATE') then
    raise exception 'FAIL: scanner service-role privileges are broader or narrower than intended';
  end if;

  -- Attachment creation RPC is invoker-secured; only signed-in users can execute.
  select p.prosecdef,
         pg_catalog.pg_get_functiondef(p.oid) as definition,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
         has_function_privilege('anon', p.oid, 'execute') as anon_exec,
         has_function_privilege('public', p.oid, 'execute') as public_exec
    into v_function
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'create_message_with_attachment';
  if not found or v_function.prosecdef is distinct from false
     or v_function.auth_exec is distinct from true
     or v_function.anon_exec is distinct from false
     or v_function.public_exec is distinct from false then
    raise exception 'FAIL: create_message_with_attachment security/grants incorrect';
  end if;
  if v_function.definition not like '%image/jpeg%'
     or v_function.definition not like '%application/pdf%'
     or v_function.definition like '%application/msword%'
     or v_function.definition like '%text/csv%' then
    raise exception 'FAIL: attachment RPC does not enforce PDF/JPEG only';
  end if;

  -- Inbox summary is read-only and invoker-secured.
  select p.prosecdef,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
         has_function_privilege('anon', p.oid, 'execute') as anon_exec,
         has_function_privilege('public', p.oid, 'execute') as public_exec
    into v_function
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'get_my_conversation_summaries';
  if not found or v_function.prosecdef is distinct from false
     or v_function.auth_exec is distinct from true
     or v_function.anon_exec is distinct from false
     or v_function.public_exec is distinct from false then
    raise exception 'FAIL: get_my_conversation_summaries security/grants incorrect';
  end if;

  -- Rate limiter is private, safe to call as authenticated, but no direct table reads.
  select p.prosecdef,
         coalesce(p.proconfig, array[]::text[]) as config,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
         has_function_privilege('anon', p.oid, 'execute') as anon_exec,
         has_function_privilege('public', p.oid, 'execute') as public_exec
    into v_function
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'private' and p.proname = 'consume_rate_limit';
  if not found or v_function.prosecdef is distinct from true
     or not ('search_path=""' = any(v_function.config))
     or v_function.auth_exec is distinct from true
     or v_function.anon_exec is distinct from false
     or v_function.public_exec is distinct from false then
    raise exception 'FAIL: consume_rate_limit security/grants incorrect';
  end if;
  if has_table_privilege('authenticated', 'private.rate_limit_hits', 'select') then
    raise exception 'FAIL: authenticated users can read rate-limit internals';
  end if;

  -- Formal request workflow: RLS, guard and audit triggers must exist.
  if not (select relrowsecurity from pg_catalog.pg_class where oid = 'public.access_requests'::regclass) then
    raise exception 'FAIL: access_requests RLS is disabled';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.access_requests'::regclass
      and tgname = 'access_requests_guard_update' and not tgisinternal
  ) then
    raise exception 'FAIL: access request update guard is missing';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.access_requests'::regclass
      and tgname = 'access_requests_audit_insert' and not tgisinternal
  ) or not exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.access_requests'::regclass
      and tgname = 'access_requests_audit_update' and not tgisinternal
  ) then
    raise exception 'FAIL: access request audit triggers are missing';
  end if;

  -- No test accounts may remain in the development project.
  if exists (
    select 1 from public.profiles
    where email ilike '%@example.invalid' or email ilike 'stage5-%'
  ) then
    raise exception 'FAIL: fake test profile remained in development database';
  end if;

  -- Attachment realtime is required for scan status changes to reach the chat UI.
  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'attachments'
  ) then
    raise exception 'FAIL: attachments is not in Supabase Realtime';
  end if;

  raise notice 'PASS: RLS, private Storage, PDF/JPEG-only allowlist/read gate, upload rate limit, scanner grants, RPCs, audit and Realtime verified';
end;
$check$;
