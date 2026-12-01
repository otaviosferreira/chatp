# 4. Regras de negócio

As regras abaixo consolidam as restrições visíveis no README, nas migrations e na documentação das etapas de autenticação, comunicação e segurança. Regras ainda em conflito com documentos antigos estão identificadas.

## 4.1 Acesso e contas

- **RN-001 — Público interno:** somente funcionários cadastrados pela equipe de TI podem utilizar o sistema.
- **RN-002 — Sem cadastro público:** a interface não oferece auto cadastro; o provisionamento é realizado por fluxo administrativo.
- **RN-003 — Conta ativa:** somente perfil com status active pode acessar áreas protegidas e participar de novas interações.
- **RN-004 — Perfis:** o banco utiliza os papéis employee e it_admin; ações administrativas devem validar o papel no servidor e no banco.
- **RN-005 — Preservação do histórico:** a desativação de perfil não deve ser confundida com exclusão física de registros históricos.

## 4.2 Conversas e grupos

- **RN-006 — Conversa direta:** uma conversa direta é vinculada a dois participantes e sua criação deve ser idempotente.
- **RN-007 — Conversa em grupo:** grupos possuem título e participantes vinculados à conversa.
- **RN-008 — Limite do grupo:** um grupo não pode ultrapassar 50 participantes ativos.
- **RN-009 — Administração de grupo:** somente o criador autorizado pode adicionar/remover membros; a saída do criador deve transferir a titularidade conforme a regra implementada.
- **RN-010 — Arquivamento:** a ação de excluir grupo deve seguir o fluxo de arquivamento previsto, preservando a rastreabilidade.
- **RN-011 — Participação ativa:** somente participante ativo da conversa pode consultar seu conteúdo e seus anexos.
- **RN-012 — Sem comunicados em massa:** o produto é destinado a conversas internas e não deve ser descrito como ferramenta de disparo público.

## 4.3 Mensagens e notificações

- **RN-013 — Conteúdo textual:** mensagens de texto devem respeitar o limite de até 10.000 caracteres.
- **RN-014 — Recibos por destinatário:** entrega e leitura devem ser registradas individualmente para cada destinatário.
- **RN-015 — Histórico progressivo:** o histórico deve carregar mensagens antigas em blocos de 50 usando cursor estável.
- **RN-016 — Busca autorizada:** pesquisa deve respeitar as mesmas regras de acesso do conteúdo consultado.
- **RN-017 — Notificação sem conteúdo:** a notificação do sistema não deve revelar o texto da mensagem.
- **RN-018 — Consentimento do navegador:** a aplicação só deve solicitar/usar notificações do navegador após ação explícita do usuário.

## 4.4 Documentos

- **RN-019 — Bucket privado:** documentos são armazenados no bucket chat-attachments, configurado como privado.
- **RN-020 — Limite de arquivo:** cada arquivo pode ter no máximo 10 MiB (10.485.760 bytes).
- **RN-021 — Tipos permitidos:** aceitar exclusivamente PDF (`.pdf` + `application/pdf`) e JPEG (`.jpg`/`.jpeg` + `image/jpeg`). Outros formatos, extensões/MIME divergentes e conteúdo com assinatura incompatível devem ser recusados.
- **RN-022 — Download restrito:** somente funcionário ativo que participa da conversa e possui o metadado correspondente pode baixar o documento.
- **RN-023 — Scanner obrigatório para aceite seguro:** o serviço ClamAV deve estar implantado, saudável e conectado ao endpoint da aplicação; documento só pode ser considerado verificado após resultado de scan real. O código e o blueprint existem, mas o aceite operacional depende de configuração e teste ponta a ponta.

**Decisão registrada em 01/12/2026:** conforme a orientação explícita do responsável pelo produto nesta execução, o escopo de anexos fica restrito a PDF e JPEG. A migration `20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql` implementa a regra no Storage, RPC, trigger e política de leitura. Documentos antigos foram alinhados; DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT e CSV não são permitidos.

## 4.5 Auditoria e solicitações

- **RN-024 — Trilha append-only:** logs de auditoria não podem ser alterados ou excluídos pelo aplicativo.
- **RN-025 — Acesso a logs:** consulta à auditoria depende de usuário autenticado com papel it_admin, conforme policies e verificações do painel.
- **RN-026 — Rastreabilidade:** eventos administrativos devem conter ator, ação, alvo, data/hora e detalhes pertinentes.
- **RN-027 — Solicitação formal:** solicitações devem conter tipo, justificativa e estado; quando aplicável, guardar referência e horários do fluxo.
- **RN-028 — Sem garantia jurídica automática:** o registro de uma solicitação não garante que toda autoridade ou provedor notificará previamente a organização.

## 4.6 Matriz resumida de permissões

| Ação | Funcionário ativo | Administrador de TI |
|---|---:|---:|
| Entrar no sistema | Sim | Sim |
| Consultar seu perfil/diretório permitido | Sim | Sim |
| Participar de conversas | Sim | Sim |
| Consultar conversa da qual participa | Sim | Sim |
| Consultar conversa de que não participa | Não | Não por padrão; RLS exige participação ativa |
| Enviar mensagem em conversa permitida | Sim | Conforme participação |
| Criar/administrar funcionários | Não | Sim, nas operações administrativas implementadas |
| Consultar painel de auditoria | Não | Sim |
| Alterar/excluir logs pelo aplicativo | Não | Não |
| Baixar documento de conversa alheia | Não | Não |

## 4.7 Regra de controle de mudança

Qualquer alteração de papéis, permissões, limite de grupo, tamanho/tipos de documento ou regra de retenção deve ser aprovada pelo responsável de produto e acompanhada de atualização nas migrations, testes, requisitos, critérios e slides.
