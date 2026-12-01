-- Verificacao estrutural do fluxo de documentos do ChatP.
-- Somente leitura: nao cria contas, arquivos ou mensagens de teste.

do $test$
declare
  v_bucket record;
  v_function record;
  v_policy_count integer;
begin
  select id, public, file_size_limit, allowed_mime_types
    into v_bucket
  from storage.buckets
  where id = 'chat-attachments';

  if not found then
    raise exception 'FAIL: bucket chat-attachments inexistente';
  end if;
  if v_bucket.public is distinct from false then
    raise exception 'FAIL: bucket de anexos nao e privado';
  end if;
  if v_bucket.file_size_limit <> 10485760 then
    raise exception 'FAIL: limite do bucket diferente de 10 MB';
  end if;
  if cardinality(v_bucket.allowed_mime_types) <> 2
     or not (v_bucket.allowed_mime_types @> array['application/pdf', 'image/jpeg']::text[]) then
    raise exception 'FAIL: bucket deve aceitar somente application/pdf e image/jpeg';
  end if;

  select count(*) into v_policy_count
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
    raise exception 'FAIL: policies de Storage ausentes ou com role incorreta';
  end if;

  if not (select relrowsecurity from pg_catalog.pg_class where oid = 'public.attachments'::regclass) then
    raise exception 'FAIL: RLS de public.attachments esta desabilitada';
  end if;

  select p.prosecdef,
         pg_catalog.pg_get_functiondef(p.oid) as definition,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
         has_function_privilege('anon', p.oid, 'execute') as anon_exec,
         has_function_privilege('public', p.oid, 'execute') as public_exec
    into v_function
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'create_message_with_attachment';

  if not found then
    raise exception 'FAIL: RPC create_message_with_attachment inexistente';
  end if;
  if v_function.prosecdef is distinct from false then
    raise exception 'FAIL: RPC nao esta em SECURITY INVOKER';
  end if;
  if v_function.auth_exec is distinct from true
     or v_function.anon_exec is distinct from false
     or v_function.public_exec is distinct from false then
    raise exception 'FAIL: grants da RPC estao incorretos';
  end if;
  if v_function.definition not like '%image/jpeg%'
     or v_function.definition not like '%application/pdf%'
     or v_function.definition like '%application/msword%'
     or v_function.definition like '%text/csv%' then
    raise exception 'FAIL: RPC nao restringe novos anexos a PDF e JPEG';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.attachments'::regclass
      and tgname = 'attachments_enforce_file_type'
      and not tgisinternal
  ) then
    raise exception 'FAIL: trigger de restricao de tipo de arquivo ausente';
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
    raise exception 'FAIL: download nao filtra formatos legados nao permitidos';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'attachments'
  ) then
    raise exception 'FAIL: public.attachments nao esta no Supabase Realtime';
  end if;

  raise notice 'PASS: bucket privado, 10 MB, somente PDF/JPEG, trigger, RPC, RLS, policies, grants e Realtime confirmados';
end;
$test$;
