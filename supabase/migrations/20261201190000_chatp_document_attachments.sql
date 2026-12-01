-- ChatP — envio de documentos em conversas privadas.
-- Bucket privado, acesso por participante ativo, metadados atomicos e realtime.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-attachments',
  'chat-attachments',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'text/plain',
    'text/csv'
  ]
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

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
    then (select private.is_conversation_member(((storage.foldername(name))[1])::uuid))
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
      and (select private.is_conversation_member(a.conversation_id))
  )
);

drop policy if exists chat_attachments_delete_uploader on storage.objects;
create policy chat_attachments_delete_uploader
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'chat-attachments'
  and (select private.is_active_employee())
  and cardinality(storage.foldername(name)) = 2
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and case
    when (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then (select private.is_conversation_member(((storage.foldername(name))[1])::uuid))
    else false
  end
);

create or replace function public.create_message_with_attachment(
  p_conversation_id uuid,
  p_body text,
  p_object_path text,
  p_original_name text,
  p_extension text,
  p_mime_type text,
  p_size_bytes bigint
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_message_id uuid;
  v_allowed boolean;
begin
  if v_user_id is null
     or not private.is_active_employee()
     or not private.is_conversation_member(p_conversation_id) then
    raise exception 'ACTIVE_CONVERSATION_MEMBER_REQUIRED' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id and c.archived_at is null
  ) then
    raise exception 'CONVERSATION_NOT_AVAILABLE' using errcode = '42501';
  end if;

  if pg_catalog.length(coalesce(p_body, '')) > 10000 then
    raise exception 'MESSAGE_TOO_LONG' using errcode = '22023';
  end if;

  if p_original_name is null
     or pg_catalog.length(p_original_name) < 1
     or pg_catalog.length(p_original_name) > 180
     or p_size_bytes is null
     or p_size_bytes < 1
     or p_size_bytes > 10485760 then
    raise exception 'INVALID_ATTACHMENT_METADATA' using errcode = '22023';
  end if;

  v_allowed := case
    when p_extension = 'pdf' then p_mime_type = 'application/pdf'
    when p_extension = 'doc' then p_mime_type = 'application/msword'
    when p_extension = 'docx' then p_mime_type = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    when p_extension = 'xls' then p_mime_type = 'application/vnd.ms-excel'
    when p_extension = 'xlsx' then p_mime_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    when p_extension = 'ppt' then p_mime_type = 'application/vnd.ms-powerpoint'
    when p_extension = 'pptx' then p_mime_type = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    when p_extension = 'txt' then p_mime_type = 'text/plain'
    when p_extension = 'csv' then p_mime_type = 'text/csv'
    else false
  end;

  if not coalesce(v_allowed, false) then
    raise exception 'UNSUPPORTED_ATTACHMENT_TYPE' using errcode = '22023';
  end if;

  if pg_catalog.array_length(pg_catalog.string_to_array(p_object_path, '/'), 1) <> 3
     or pg_catalog.split_part(p_object_path, '/', 1) <> p_conversation_id::text
     or pg_catalog.split_part(p_object_path, '/', 2) <> v_user_id::text then
    raise exception 'INVALID_ATTACHMENT_PATH' using errcode = '22023';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (p_conversation_id, v_user_id, coalesce(nullif(pg_catalog.btrim(p_body), ''), 'Documento enviado'))
  returning id into v_message_id;

  insert into public.attachments (
    message_id,
    conversation_id,
    uploaded_by,
    bucket_id,
    object_path,
    original_name,
    extension,
    mime_type,
    size_bytes
  )
  values (
    v_message_id,
    p_conversation_id,
    v_user_id,
    'chat-attachments',
    p_object_path,
    p_original_name,
    p_extension,
    p_mime_type,
    p_size_bytes
  );

  return v_message_id;
end;
$function$;

revoke all on function public.create_message_with_attachment(uuid, text, text, text, text, text, bigint) from public, anon;
grant execute on function public.create_message_with_attachment(uuid, text, text, text, text, text, bigint) to authenticated;

do $publication$
begin
  if not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'attachments'
  ) then
    alter publication supabase_realtime add table public.attachments;
  end if;
end;
$publication$;

comment on function public.create_message_with_attachment(uuid, text, text, text, text, text, bigint) is
  'Cria mensagem e metadados do documento atomicamente sob as politicas RLS do remetente ativo.';
comment on policy chat_attachments_upload_member on storage.objects is
  'Somente funcionario ativo e participante pode enviar documento para pasta da conversa e identidade autenticada.';
comment on policy chat_attachments_read_member on storage.objects is
  'Download privado somente para participantes ativos com metadado de anexo registrado na conversa.';
comment on policy chat_attachments_delete_uploader on storage.objects is
  'Permite ao remetente remover apenas objeto da pasta da conversa a que ainda pertence.';