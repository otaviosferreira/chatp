-- ChatP: restringe anexos a PDF e JPEG sem apagar arquivos historicos.
-- O bucket permanece privado e com limite de 10 MB.

update storage.buckets
set allowed_mime_types = array['application/pdf', 'image/jpeg']::text[],
    file_size_limit = 10485760,
    public = false
where id = 'chat-attachments';

do $bucket$
begin
  if not exists (select 1 from storage.buckets where id = 'chat-attachments') then
    raise exception 'Bucket chat-attachments nao encontrado';
  end if;
end;
$bucket$;

create or replace function private.enforce_chat_attachment_file_type()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if not (
    (new.extension = 'pdf' and new.mime_type = 'application/pdf')
    or (new.extension in ('jpg', 'jpeg') and new.mime_type = 'image/jpeg')
  ) then
    raise exception 'UNSUPPORTED_ATTACHMENT_TYPE' using errcode = '22023';
  end if;

  return new;
end;
$function$;

drop trigger if exists attachments_enforce_file_type on public.attachments;
create trigger attachments_enforce_file_type
before insert or update of extension, mime_type
on public.attachments
for each row
execute function private.enforce_chat_attachment_file_type();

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

  v_allowed := (
    p_extension = 'pdf' and p_mime_type = 'application/pdf'
  ) or (
    p_extension in ('jpg', 'jpeg') and p_mime_type = 'image/jpeg'
  );

  if not coalesce(v_allowed, false) then
    raise exception 'UNSUPPORTED_ATTACHMENT_TYPE' using errcode = '22023';
  end if;

  if pg_catalog.array_length(pg_catalog.string_to_array(p_object_path, '/'), 1) <> 3
     or pg_catalog.split_part(p_object_path, '/', 1) <> p_conversation_id::text
     or pg_catalog.split_part(p_object_path, '/', 2) <> v_user_id::text then
    raise exception 'INVALID_ATTACHMENT_PATH' using errcode = '22023';
  end if;

  insert into public.messages (conversation_id, sender_id, body)
  values (p_conversation_id, v_user_id, coalesce(nullif(pg_catalog.btrim(p_body), ''), 'Arquivo enviado'))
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
      and (
        (a.extension = 'pdf' and a.mime_type = 'application/pdf')
        or (a.extension in ('jpg', 'jpeg') and a.mime_type = 'image/jpeg')
      )
      and (select private.is_conversation_member(a.conversation_id))
  )
);

comment on function private.enforce_chat_attachment_file_type() is
  'Aceita somente PDF e JPEG em novos registros ou alteracoes de metadados de anexos.';
comment on policy chat_attachments_read_member on storage.objects is
  'Download somente de PDF/JPEG verificado como limpo para participantes ativos da conversa.';
