# Etapa 4 — Comunicação interna

**Projeto:** ChatP — Comunicação Corporativa Privada da Calunga  
**Branch:** `feat/etapa-4-comunicacao`  
**Base:** `feat/etapa-3-administracao`  
**Supabase:** `xspfkbqfjgklqplkevfx`

## Escopo desta entrega

- Conversas individuais iniciadas por qualquer funcionário ativo.
- Conversas em grupo com nome e participantes ativos.
- Persistência de mensagens no PostgreSQL.
- Atualização em tempo real com Supabase Realtime / Postgres Changes.
- Recibos individuais de entrega e leitura.
- Adicionar/remover participantes pelo criador do grupo e transferência de titularidade quando o criador sai.
- Pesquisa em português de funcionários, grupos e mensagens, limitada aos dados que o usuário pode consultar, com destaque do termo.
- Histórico de mensagens com carregamento progressivo de 50 itens por cursor estável (`created_at` + `id`), sem duplicatas.
- Resumo da caixa de entrada via RPC `get_my_conversation_summaries`, com total integral de mensagens não lidas por conversa (não limitado às 50 mensagens mais recentes).
- Notificações do navegador somente após ação explícita do usuário para conceder permissão; o conteúdo da mensagem não é incluído na notificação do sistema.
- Envio de arquivos PDF (`.pdf`) e imagens JPEG (`.jpg`/`.jpeg`) junto da mensagem, com download autenticado para participantes ativos por bucket privado no Supabase Storage. Limite de 10 MB por arquivo.
- Painel administrativo com navegação para Funcionários, Auditoria, Registros e Configurações; auditoria com filtros por período, usuário e ação e paginação de 25 eventos.

## Segurança e banco

A migration `20261125025510_etapa_4_comunicacao.sql` cria:
- `public.message_receipts`, com RLS e leitura limitada ao destinatário ou remetente da mensagem.
- Trigger que cria um recibo para cada destinatário ativo quando uma mensagem é inserida.
- RPCs para criar conversa direta/grupo, administrar participantes, sair e marcar mensagens como entregues/lidas.
- Índice GIN para pesquisa textual em português.
- Publicação Realtime para `messages`, `message_receipts`, `conversations` e `conversation_members`.

As funções RPC expostas no schema `public` são `SECURITY DEFINER` intencionalmente porque o cliente não recebe privilégios diretos para inserir/alterar conversas ou participantes. Cada função valida usuário ativo, identidade, participação e papel do criador do grupo; todas usam `search_path = ''`; execução é revogada de `PUBLIC` e `anon`, concedida somente a `authenticated`. O Security Advisor emite um aviso genérico para as sete funções SECURITY DEFINER acessíveis a autenticados; isso é uma decisão arquitetural documentada, não um alerta ocultado. Deve ser revisado novamente em SQA.

A migration `20261201131522_chatp_document_attachments.sql` criou o bucket privado `chat-attachments`, originalmente com allowlist ampla, políticas de upload/leitura/remoção e a RPC `create_message_with_attachment` como `SECURITY INVOKER`. A migration `20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql` restringiu definitivamente o bucket a `application/pdf` e `image/jpeg`, manteve o limite de 10 MB, atualizou a RPC e adicionou trigger de proteção. Os downloads de anexos legados em outros formatos também ficam bloqueados; os objetos antigos não são apagados automaticamente.

O arquivo PDF ou JPEG é enviado diretamente do navegador para o bucket privado, sem passar pelo corpo da Server Action da Vercel. O upload aceita somente `application/pdf` e `image/jpeg`, extensões `.pdf`, `.jpg` ou `.jpeg`, limite de 10 MB e limite de 15 envios por funcionário/hora. Navegador e scanner conferem assinatura básica do conteúdo; a allowlist também é imposta pelo Storage, RPC e trigger no banco. O estado inicial do anexo é `pending`; o download exige formato permitido e `scan_status = 'clean'`. O scanner ClamAV ainda depende de implantação no Render e configuração de URL/token na Vercel Preview. Sem scanner saudável, o arquivo permanece bloqueado.

## Arquivos

- `app/app/conversas/page.tsx`: diretório, lista, criação de conversas e pesquisa categorizada de funcionários, grupos e mensagens com destaque.
- `app/app/conversas/actions.ts`: Server Actions para mensagens e gestão de participantes; o upload de binário é feito diretamente pelo navegador para evitar limites de payload da Vercel.
- `app/app/conversas/[id]/page.tsx`: detalhes, participantes e histórico.
- `app/app/conversas/[id]/chat-thread.tsx`: assinatura Realtime para mensagens/anexos, seletor restrito a PDF/JPEG, verificação de assinatura e scan, download autenticado, recibos, notificações genéricas e paginação do histórico.
- `app/app/admin/auditoria/page.tsx`: filtros por data, usuário e evento, com paginação.
- `app/app/admin/registros/page.tsx`: últimos eventos da aplicação e acesso ao painel de logs técnicos da Vercel.
- `app/app/admin/configuracoes/page.tsx`: visão somente leitura de configuração, sem revelar segredos.
- `supabase/migrations/20261201131522_chatp_document_attachments.sql`: bucket privado, policies Storage, RPC invoker e publicação Realtime de anexos.
- `supabase/tests/etapa_4_chat_checks.sql`: teste transacional de chat com identidades fictícias; todas as alterações são revertidas.
- `supabase/tests/etapa_4_attachments_checks.sql`: verificação estrutural de bucket, policies, grants, RLS e Realtime de anexos.
- `supabase/migrations/20261201155649_chatp_checklist_foundation_source.sql`: rate limit de upload, estado do scanner, grants restritos do papel de serviço, download somente após scan limpo e resumo completo de não lidas.
- `supabase/migrations/20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql`: allowlist PDF/JPEG, validação no banco e bloqueio de download para formatos legados fora da regra.

## Evidência de banco

O script `etapa_4_chat_checks.sql` foi executado no Supabase de desenvolvimento:
- criação idempotente de conversa individual;
- criação de grupo;
- envio de mensagem sob papel `authenticated`;
- criação automática de recibo por destinatário;
- marcação de entregue/lida e visibilidade do recibo ao remetente;
- isolamento: terceiro usuário não lê mensagens nem marca conversa como lida;
- somente o criador administra participantes;
- transferência de titularidade ao sair o criador do grupo.

**Resultado:** PASSOU. O teste foi executado em transação e terminou com `ROLLBACK`; as três contas fictícias e todas as mensagens/conversas de teste foram removidas pela reversão.

## Atualização 26/11/2026

- A branch foi reconciliada com a versão mais recente da Etapa 3 por commit de merge; login, primeiro acesso e recuperação self-service foram preservados.
- Login e home consultam `app_metadata` retornada pelo `auth.getUser()` e não exigem a chave Admin para o acesso comum ao Preview.
- O histórico agora oferece botão para carregar 50 mensagens anteriores com cursor composto por data e UUID; a posição de rolagem é preservada.
- Issue #28: recibos das mensagens antigas passaram a ser carregados, a detecção de próxima página usa consulta `limite + 1`, o cursor é enviado entre aspas e a rolagem é compensada também no Safari. Detalhes em [ISSUE-28-PAGINACAO-HISTORICO.md](ISSUE-28-PAGINACAO-HISTORICO.md).
- A pesquisa foi ampliada para funcionários, grupos e mensagens, respeitando RLS, e destaca as ocorrências do termo.
- Notificações do sistema exibem texto genérico e não expõem o conteúdo privado da mensagem.

## Limitações e aceite pendente

- Build Vercel do commit `0a578a1` concluiu com READY; Preview: https://chatp-nd641f3yi-otavioferreira-5984s-projects.vercel.app.
- Teste visual e WebSocket com duas sessões de navegador independentes ainda precisa ser realizado. O teste SQL simula três identidades no banco, mas não substitui a validação de WebSocket entre dois navegadores.
- Pesquisa agora usa debounce, paginação independente por categoria e pesquisa full-text em português usando o índice GIN; a validação visual dos resultados ainda depende dos testes manuais.
- A contagem de não lidas passou a ser calculada integralmente no banco por conversa. Medição com volume representativo permanece pendente.
- O status de não lidas na lista é limitado às mensagens carregadas na consulta atual; otimização de resumo por conversa deve ser feita antes de grandes volumes.
- Upload e download estão implementados com bloqueio até scan limpo. O motor ClamAV está em código, mas Render e env vars da Vercel ainda não foram provisionados; o teste EICAR, duas contas e teste negativo de não participante continuam pendentes. Não utilizar documentos sensíveis até finalizar essa implantação e o aceite SQA.
- Não marcar Issues #21–30 como concluídas até validação funcional completa.
