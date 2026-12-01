"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const ATTACHMENT_BUCKET = "chat-attachments";
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;

const DOCUMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  csv: "text/csv",
};

async function requireActiveEmployee() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", user.id)
    .maybeSingle();

  if (error || profile?.status !== "active") redirect("/login?reason=inactive");
  return { supabase, user };
}

async function validateDocument(file: File) {
  if (file.size < 1 || file.size > MAX_ATTACHMENT_SIZE) {
    return { error: "O documento deve ter até 10 MB.", extension: "", mimeType: "", originalName: "" };
  }

  const originalName = (file.name.split(/[\\/]/).pop() ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "_")
    .trim()
    .slice(0, 180);
  const extension = originalName.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = DOCUMENT_TYPES[extension];

  if (!originalName || !mimeType) {
    return {
      error: "Formato não permitido. Envie PDF, Word, Excel, PowerPoint, TXT ou CSV.",
      extension: "",
      mimeType: "",
      originalName: "",
    };
  }

  const browserMime = file.type.toLowerCase();
  const browserMimeAllowed = !browserMime
    || browserMime === mimeType
    || browserMime === "application/octet-stream"
    || (extension === "csv" && browserMime === "application/vnd.ms-excel");
  if (!browserMimeAllowed) {
    return { error: "O tipo informado pelo navegador não corresponde à extensão do documento.", extension, mimeType, originalName };
  }

  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const startsWith = (signature: number[]) => signature.every((byte, index) => header[index] === byte);
  const isPdf = startsWith([0x25, 0x50, 0x44, 0x46, 0x2d]);
  const isZip = startsWith([0x50, 0x4b, 0x03, 0x04]);
  const isOle = startsWith([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

  if (extension === "pdf" && !isPdf) {
    return { error: "O arquivo não corresponde a um PDF válido.", extension, mimeType, originalName };
  }
  if (["docx", "xlsx", "pptx"].includes(extension) && !isZip) {
    return { error: "O arquivo Office não possui uma assinatura válida.", extension, mimeType, originalName };
  }
  if (["doc", "xls", "ppt"].includes(extension) && !isOle) {
    return { error: "O arquivo Office não possui uma assinatura válida.", extension, mimeType, originalName };
  }
  if (["txt", "csv"].includes(extension)) {
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) {
        throw new Error("binary-content");
      }
    } catch {
      return { error: "O arquivo de texto precisa estar codificado em UTF-8 e não pode conter dados binários.", extension, mimeType, originalName };
    }
  }

  return { error: "", extension, mimeType, originalName };
}

export async function startDirectConversation(formData: FormData) {
  const { supabase } = await requireActiveEmployee();
  const otherUserId = String(formData.get("other_user_id") ?? "").trim();
  if (!otherUserId) redirect("/app/conversas?error=destinatario");

  const { data, error } = await supabase.rpc("create_direct_conversation", {
    p_other_user_id: otherUserId,
  });
  if (error || typeof data !== "string") redirect("/app/conversas?error=conversa");
  redirect(`/app/conversas/${data}`);
}

export async function createGroupConversation(formData: FormData) {
  const { supabase } = await requireActiveEmployee();
  const title = String(formData.get("title") ?? "").trim();
  const memberIds = formData.getAll("member_ids").map((value) => String(value)).filter(Boolean);

  if (title.length < 1 || title.length > 120 || memberIds.length < 1) {
    redirect("/app/conversas?error=grupo");
  }

  const { data, error } = await supabase.rpc("create_group_conversation", {
    p_title: title,
    p_member_ids: memberIds,
  });
  if (error || typeof data !== "string") redirect("/app/conversas?error=grupo");
  redirect(`/app/conversas/${data}`);
}

export async function sendMessage(formData: FormData): Promise<{ error?: string }> {
  const { supabase, user } = await requireActiveEmployee();
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const fileField = formData.get("attachment");
  const file = fileField instanceof File && fileField.size > 0 ? fileField : null;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(conversationId)) {
    return { error: "Conversa inválida. Atualize a página e tente novamente." };
  }
  if (body.length > 10000 || (!body && !file)) {
    return { error: "Escreva uma mensagem ou selecione um documento." };
  }

  if (file) {
    const validation = await validateDocument(file);
    if (validation.error) return { error: validation.error };

    const objectPath = `${conversationId}/${user.id}/${crypto.randomUUID()}.${validation.extension}`;
    const { error: uploadError } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .upload(objectPath, file, {
        cacheControl: "3600",
        contentType: validation.mimeType,
        upsert: false,
      });

    if (uploadError) {
      return { error: "Não foi possível enviar o documento. Verifique sua conexão e tente novamente." };
    }

    const { error: registerError } = await supabase.rpc("create_message_with_attachment", {
      p_conversation_id: conversationId,
      p_body: body,
      p_object_path: objectPath,
      p_original_name: validation.originalName,
      p_extension: validation.extension,
      p_mime_type: validation.mimeType,
      p_size_bytes: file.size,
    });

    if (registerError) {
      await supabase.storage.from(ATTACHMENT_BUCKET).remove([objectPath]);
      return { error: "O documento foi enviado ao armazenamento, mas não pôde ser vinculado à mensagem. Tente novamente." };
    }
  } else {
    const { error } = await supabase.from("messages").insert({
      conversation_id: conversationId,
      sender_id: user.id,
      body,
    });
    if (error) return { error: "A mensagem não foi enviada. Confira sua participação na conversa e tente novamente." };
  }

  revalidatePath(`/app/conversas/${conversationId}`);
  return {};
}

export async function addGroupMember(formData: FormData) {
  const { supabase } = await requireActiveEmployee();
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const userId = String(formData.get("user_id") ?? "").trim();
  const { error } = await supabase.rpc("add_conversation_member", {
    p_conversation_id: conversationId,
    p_user_id: userId,
  });
  if (error) redirect(`/app/conversas/${conversationId}?error=participante`);
  revalidatePath(`/app/conversas/${conversationId}`);
}

export async function removeGroupMember(formData: FormData) {
  const { supabase } = await requireActiveEmployee();
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  const userId = String(formData.get("user_id") ?? "").trim();
  const { error } = await supabase.rpc("remove_conversation_member", {
    p_conversation_id: conversationId,
    p_user_id: userId,
  });
  if (error) redirect(`/app/conversas/${conversationId}?error=participante`);
  revalidatePath(`/app/conversas/${conversationId}`);
}

export async function leaveConversation(formData: FormData) {
  const { supabase } = await requireActiveEmployee();
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  if (!conversationId) redirect("/app/conversas");

  const { error } = await supabase.rpc("leave_conversation", {
    p_conversation_id: conversationId,
  });
  if (error) redirect(`/app/conversas/${conversationId}?error=sair`);

  revalidatePath("/app/conversas");
  revalidatePath(`/app/conversas/${conversationId}`);
  redirect("/app/conversas");
}

export async function deleteGroupConversation(formData: FormData) {
  const { supabase } = await requireActiveEmployee();
  const conversationId = String(formData.get("conversation_id") ?? "").trim();
  if (!conversationId) redirect("/app/conversas");

  const { error } = await supabase.rpc("delete_group_conversation", {
    p_conversation_id: conversationId,
  });
  if (error) redirect(`/app/conversas/${conversationId}?error=excluir`);

  revalidatePath("/app/conversas");
  revalidatePath(`/app/conversas/${conversationId}`);
  redirect("/app/conversas");
}
