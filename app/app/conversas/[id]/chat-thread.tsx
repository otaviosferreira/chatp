"use client";

import { FormEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MESSAGE_PAGE_SIZE, olderThanFilter, prependUnique, takePage } from "@/lib/chat/history";

type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender_name: string;
};

type Attachment = {
  id: string;
  message_id: string;
  conversation_id: string;
  bucket_id: string;
  object_path: string;
  original_name: string;
  extension: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  uploaded_by: string;
  scan_status: "pending" | "clean" | "infected" | "error";
  scanned_at: string | null;
  scan_engine: string | null;
};

type Receipt = {
  message_id: string;
  user_id: string;
  delivered_at: string | null;
  read_at: string | null;
};

const ATTACHMENT_BUCKET = "chat-attachments";
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

const ATTACHMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
};

function isSupportedAttachment(attachment: Pick<Attachment, "extension" | "mime_type">) {
  const extension = attachment.extension.toLowerCase();
  const mimeType = attachment.mime_type.toLowerCase();
  return (extension === "pdf" && mimeType === "application/pdf")
    || ((extension === "jpg" || extension === "jpeg") && mimeType === "image/jpeg");
}

async function validateDocument(file: File): Promise<string | null> {
  if (file.size < 1 || file.size > MAX_ATTACHMENT_SIZE) {
    return "O arquivo deve ter até 10 MB.";
  }

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = ATTACHMENT_TYPES[extension];
  if (!mimeType) {
    return "Formato não permitido. Envie somente PDF ou JPEG (.jpg/.jpeg).";
  }

  const browserMime = file.type.toLowerCase();
  const browserMimeAllowed = !browserMime
    || browserMime === mimeType
    || browserMime === "application/octet-stream";
  if (!browserMimeAllowed) {
    return "O tipo informado pelo navegador não corresponde à extensão do arquivo.";
  }

  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const isPdf = header[0] === 0x25 && header[1] === 0x50
    && header[2] === 0x44 && header[3] === 0x46 && header[4] === 0x2d;
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;

  if (extension === "pdf" && !isPdf) return "O arquivo não corresponde a um PDF válido.";
  if ((extension === "jpg" || extension === "jpeg") && !isJpeg) {
    return "O arquivo não corresponde a uma imagem JPEG válida.";
  }

  return null;
}

function formatFileSize(bytes: number) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function ChatThread({
  conversationId,
  currentUserId,
  initialMessages,
  initialReceipts,
  initialAttachments,
  hasMoreInitialMessages,
  sendMessage,
}: {
  conversationId: string;
  currentUserId: string;
  initialMessages: Message[];
  initialReceipts: Receipt[];
  initialAttachments: Attachment[];
  hasMoreInitialMessages: boolean;
  sendMessage: (formData: FormData) => Promise<{ error?: string }>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState(initialMessages);
  const [receipts, setReceipts] = useState(initialReceipts);
  const [attachments, setAttachments] = useState(initialAttachments);
  const [hasMore, setHasMore] = useState(hasMoreInitialMessages);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [notificationState, setNotificationState] = useState("Notificações desativadas");
  const [bodyText, setBodyText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [composerError, setComposerError] = useState("");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState("");
  const listEnd = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  // Altura da lista antes de inserir mensagens antigas no topo; usada para
  // manter a mensagem que o usuário estava vendo no mesmo lugar da tela.
  const scrollHeightBeforePrepend = useRef<number | null>(null);
  const [historyError, setHistoryError] = useState("");

  useEffect(() => {
    const channel = supabase
      .channel(`chatp-conversation-${conversationId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      }, async (payload) => {
        const row = payload.new as Omit<Message, "sender_name">;
        const { data: sender } = await supabase.from("profiles")
          .select("full_name").eq("id", row.sender_id).maybeSingle();
        const incoming: Message = { ...row, sender_name: sender?.full_name || "Funcionário" };
        setMessages((current) => current.some((message) => message.id === incoming.id)
          ? current
          : [...current, incoming]);

        if (row.sender_id !== currentUserId) {
          await supabase.rpc("mark_conversation_delivered", { p_conversation_id: conversationId });
          await supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            // Do not expose private message content in operating-system notifications.
            new Notification("Nova mensagem no ChatP", { body: "Você recebeu uma nova mensagem." });
          }
        }
      })
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "attachments",
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const attachment = payload.new as Attachment;
        setAttachments((current) => current.some((item) => item.id === attachment.id)
          ? current
          : [...current, attachment]);
      })
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "attachments",
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const updated = payload.new as Attachment;
        setAttachments((current) => current.map((item) => item.id === updated.id ? updated : item));
      })
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "message_receipts",
      }, (payload) => {
        const receipt = payload.new as Receipt;
        setReceipts((current) => {
          const withoutOld = current.filter((item) =>
            item.message_id !== receipt.message_id || item.user_id !== receipt.user_id
          );
          return [...withoutOld, receipt];
        });
      })
      .subscribe();

    void supabase.rpc("mark_conversation_delivered", { p_conversation_id: conversationId });
    void supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId, currentUserId, supabase]);

  useLayoutEffect(() => {
    const list = messageList.current;
    const previousHeight = scrollHeightBeforePrepend.current;
    if (list && previousHeight !== null) {
      scrollHeightBeforePrepend.current = null;
      list.scrollTop += list.scrollHeight - previousHeight;
      return;
    }
    listEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  async function loadOlderMessages() {
    if (!hasMore || loadingOlder || messages.length === 0) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[0];
      const { data: rows, error } = await supabase
        .from("messages")
        .select("id,conversation_id,sender_id,body,created_at")
        .eq("conversation_id", conversationId)
        .or(olderThanFilter(oldest))
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(MESSAGE_PAGE_SIZE + 1);
      if (error) throw error;

      const { rows: olderRows, hasMore: moreAvailable } = takePage(rows);
      setHistoryError("");
      const senderIds = [...new Set(olderRows.map((row) => row.sender_id))];
      const { data: senders } = senderIds.length
        ? await supabase.from("profiles").select("id,full_name").in("id", senderIds)
        : { data: [] };
      const names = new Map((senders ?? []).map((sender) => [sender.id, sender.full_name]));
      const olderMessages: Message[] = olderRows.map((row) => ({
        ...row,
        sender_name: names.get(row.sender_id) || "Funcionário",
      }));

      const olderIds = olderMessages.map((message) => message.id);
      if (olderIds.length) {
        const { data: olderReceipts, error: receiptsError } = await supabase.from("message_receipts")
          .select("message_id,user_id,delivered_at,read_at")
          .in("message_id", olderIds);
        if (receiptsError) throw receiptsError;
        if (olderReceipts?.length) {
          setReceipts((current) => {
            const key = (item: Receipt) => `${item.message_id}:${item.user_id}`;
            const existing = new Set(current.map(key));
            return [...current, ...olderReceipts.filter((item) => !existing.has(key(item)))];
          });
        }
        const { data: olderAttachments } = await supabase.from("attachments")
          .select("id,message_id,conversation_id,bucket_id,object_path,original_name,extension,mime_type,size_bytes,uploaded_by,scan_status,scanned_at,scan_engine,created_at")
          .in("message_id", olderIds);
        if (olderAttachments?.length) {
          setAttachments((current) => {
            const existing = new Set(current.map((item) => item.id));
            return [...current, ...olderAttachments.filter((item) => !existing.has(item.id))];
          });
        }
      }

      if (olderMessages.length) {
        scrollHeightBeforePrepend.current = messageList.current?.scrollHeight ?? null;
        setMessages((current) => prependUnique(current, olderMessages));
      }
      setHasMore(moreAvailable);
    } catch {
      setHistoryError("Não foi possível carregar mensagens anteriores. Tente novamente.");
    } finally {
      setLoadingOlder(false);
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = selectedFile;
    if (!bodyText.trim() && !file) {
      setComposerError("Escreva uma mensagem ou selecione um arquivo.");
      return;
    }

    setSending(true);
    setComposerError("");
    try {
      if (file) {
        const validationError = await validateDocument(file);
        if (validationError) {
          setComposerError(validationError);
          return;
        }

        const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
        const mimeType = ATTACHMENT_TYPES[extension];
        const originalName = (file.name.split(/[\\/]/).pop() ?? "")
          .replace(/[\u0000-\u001f\u007f]/g, "_")
          .trim()
          .slice(0, 180);
        const objectPath = `${conversationId}/${currentUserId}/${crypto.randomUUID()}.${extension}`;

        // O arquivo segue diretamente do navegador para o Storage privado.
        // Isso evita o limite de payload de Server Actions/Functions da Vercel.
        const { error: uploadError } = await supabase.storage
          .from(ATTACHMENT_BUCKET)
          .upload(objectPath, file, {
            cacheControl: "3600",
            contentType: mimeType,
            upsert: false,
          });
        if (uploadError) {
          setComposerError("Não foi possível enviar o documento. Verifique sua conexão e suas permissões na conversa.");
          return;
        }

        const { data: messageId, error: registerError } = await supabase.rpc("create_message_with_attachment", {
          p_conversation_id: conversationId,
          p_body: bodyText.trim(),
          p_object_path: objectPath,
          p_original_name: originalName,
          p_extension: extension,
          p_mime_type: mimeType,
          p_size_bytes: file.size,
        });

        if (registerError || typeof messageId !== "string") {
          await supabase.storage.from(ATTACHMENT_BUCKET).remove([objectPath]);
          setComposerError("O arquivo chegou ao armazenamento, mas não pôde ser vinculado à mensagem. Tente novamente.");
          return;
        }

        const { data: attachment } = await supabase.from("attachments")
          .select("id,scan_status")
          .eq("message_id", messageId)
          .maybeSingle();
        if (attachment?.id) {
          await requestAttachmentScan(attachment.id);
        }
      } else {
        const result = await sendMessage(new FormData(form));
        if (result?.error) {
          setComposerError(result.error);
          return;
        }
      }

      form.reset();
      setBodyText("");
      setSelectedFile(null);
      setComposerError("");
    } catch {
      setComposerError("Não foi possível enviar. Verifique a conexão e tente novamente.");
    } finally {
      setSending(false);
    }
  }

  async function requestAttachmentScan(attachmentId: string) {
    setDownloadError("");
    try {
      const response = await fetch(`/api/attachments/${attachmentId}/scan`, {
        method: "POST",
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({})) as { status?: Attachment["scan_status"]; error?: string };
      if (result.status) {
        setAttachments((current) => current.map((item) =>
          item.id === attachmentId ? { ...item, scan_status: result.status! } : item
        ));
      }
      if (!response.ok) {
        setDownloadError(response.status === 503
          ? "O scanner antimalware ainda não está configurado ou está indisponível. O documento permanece bloqueado para download."
          : result.error === "attachment_blocked"
            ? "O scanner identificou conteúdo suspeito. O documento foi bloqueado."
            : "Não foi possível verificar o documento. O download continuará bloqueado.");
      }
    } catch {
      setDownloadError("Não foi possível contactar o scanner antimalware. O documento permanece bloqueado.");
    }
  }

  async function downloadAttachment(attachment: Attachment) {
    if (!isSupportedAttachment(attachment)) {
      setDownloadError("Este anexo usa um formato não permitido. Somente PDF e JPEG podem ser baixados.");
      return;
    }
    if (attachment.scan_status !== "clean") {
      setDownloadError(attachment.scan_status === "infected"
        ? "Este documento foi bloqueado pelo scanner antimalware."
        : "Este documento ainda não foi aprovado pelo scanner antimalware.");
      return;
    }
    setDownloadingId(attachment.id);
    setDownloadError("");
    try {
      const { data, error } = await supabase.storage
        .from(attachment.bucket_id)
        .download(attachment.object_path);
      if (error || !data) throw error ?? new Error("Arquivo não encontrado");

      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = attachment.original_name;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    } catch {
      setDownloadError("Não foi possível baixar este documento. Confirme se você ainda participa da conversa.");
    } finally {
      setDownloadingId(null);
    }
  }

  async function enableNotifications() {
    if (typeof Notification === "undefined") {
      setNotificationState("Este navegador não oferece notificações.");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationState(permission === "granted" ? "Notificações ativadas" : "Permissão não concedida");
  }

  return (
    <section className="chat-thread">
      <div className="chat-thread-toolbar">
        <span className="muted" aria-live="polite">{notificationState}</span>
        <button className="secondary-action" type="button" onClick={enableNotifications}>Ativar notificações</button>
      </div>

      <div className="message-list" ref={messageList} aria-live="polite" aria-relevant="additions">
        {historyError && <p className="notice" role="alert">{historyError}</p>}
        {downloadError && <p className="notice" role="alert">{downloadError}</p>}
        {hasMore && (
          <button className="secondary-action" type="button" onClick={loadOlderMessages} disabled={loadingOlder}>
            {loadingOlder ? "Carregando..." : "Carregar mensagens anteriores"}
          </button>
        )}
        {messages.map((message) => {
          const own = message.sender_id === currentUserId;
          const messageReceipts = receipts.filter((receipt) => receipt.message_id === message.id);
          const messageAttachments = attachments.filter((attachment) => attachment.message_id === message.id);
          const delivered = messageReceipts.filter((receipt) => receipt.delivered_at).length;
          const read = messageReceipts.filter((receipt) => receipt.read_at).length;
          const status = !own ? "" : read > 0
            ? (messageReceipts.length > 1 ? `Lida por ${read}` : "Lida")
            : delivered > 0 ? "Entregue" : "Enviada";

          return (
            <article className={own ? "message-bubble own-message" : "message-bubble"} key={message.id}>
              {!own && <strong className="message-sender">{message.sender_name}</strong>}
              {message.body && <p>{message.body}</p>}
              {messageAttachments.map((attachment) => (
                <div className={`chat-attachment-card scan-${attachment.scan_status}`} key={attachment.id}>
                  <div className="chat-attachment-details">
                    <span className="chat-attachment-icon" aria-hidden="true">📄</span>
                    <span>
                      <strong title={attachment.original_name}>{attachment.original_name}</strong>
                      <small>{attachment.extension.toUpperCase()} · {formatFileSize(attachment.size_bytes)} · {
                        !isSupportedAttachment(attachment) ? "Formato não permitido" :
                        attachment.scan_status === "clean" ? "Verificado" :
                        attachment.scan_status === "infected" ? "Bloqueado" :
                        attachment.scan_status === "error" ? "Falha na verificação" :
                        "Aguardando verificação"
                      }</small>
                    </span>
                  </div>
                  <div className="chat-attachment-actions">
                    {isSupportedAttachment(attachment) && attachment.scan_status !== "clean" && attachment.scan_status !== "infected" && (
                      <button
                        className="chat-attachment-download"
                        type="button"
                        onClick={() => requestAttachmentScan(attachment.id)}
                        disabled={downloadingId === attachment.id}
                      >
                        Verificar
                      </button>
                    )}
                    <button
                      className="chat-attachment-download"
                      type="button"
                      onClick={() => downloadAttachment(attachment)}
                      disabled={downloadingId === attachment.id || !isSupportedAttachment(attachment) || attachment.scan_status !== "clean"}
                      title={!isSupportedAttachment(attachment) ? "Somente PDF e JPEG são permitidos" : attachment.scan_status !== "clean" ? "Download liberado somente após verificação antimalware" : "Baixar arquivo"}
                    >
                      {downloadingId === attachment.id ? "Baixando..." : "Baixar"}
                    </button>
                  </div>
                </div>
              ))}
              <footer>
                <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</time>
                {status && <span>{status}</span>}
              </footer>
            </article>
          );
        })}
        {messages.length === 0 && <p className="muted chat-empty-state">Envie a primeira mensagem para iniciar a conversa.</p>}
        <div ref={listEnd} />
      </div>

      <form onSubmit={handleSend} className="message-composer" encType="multipart/form-data">
        <input type="hidden" name="conversation_id" value={conversationId} />
        <textarea
          name="body"
          rows={2}
          maxLength={10000}
          value={bodyText}
          onChange={(event) => setBodyText(event.target.value)}
          placeholder="Escreva uma mensagem..."
          aria-label="Mensagem"
        />
        <div className="message-composer-tools">
          <label className="chat-attachment-picker" htmlFor={`chat-attachment-${conversationId}`}>
            <span aria-hidden="true">📎</span> Anexar arquivo
          </label>
          <input
            ref={fileInput}
            id={`chat-attachment-${conversationId}`}
            className="chat-attachment-input"
            type="file"
            name="attachment"
            accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg"
            onChange={(event) => {
              setSelectedFile(event.target.files?.[0] ?? null);
              setComposerError("");
            }}
          />
          <span className="chat-attachment-hint">PDF ou JPEG (.jpg/.jpeg) · até 10 MB</span>
          <button className="primary-button" type="submit" disabled={sending || (!bodyText.trim() && !selectedFile)}>
            {sending ? "Enviando..." : "Enviar"}
          </button>
        </div>
        {selectedFile && (
          <div className="chat-selected-file">
            <span>{selectedFile.name} · {formatFileSize(selectedFile.size)}</span>
            <button
              type="button"
              className="chat-remove-file"
              onClick={() => {
                setSelectedFile(null);
                if (fileInput.current) fileInput.current.value = "";
              }}
            >
              Remover
            </button>
          </div>
        )}
        {composerError && <p className="chat-composer-error" role="alert">{composerError}</p>}
      </form>
    </section>
  );
}
