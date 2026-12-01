# Etapa 5 — SQA, segurança e regressão

**Projeto:** ChatP  
**Branch de validação:** feat/etapa-4-comunicacao  
**Ambiente:** Supabase de desenvolvimento + Vercel Preview  
**Atualização:** 01/12/2026  
**Dados:** identidades fictícias @example.invalid; transações de teste revertidas.

## Correções aplicadas

- Migration 20261127060858_etapa_5_hardening_rls_grupos.sql aplicada no Supabase de desenvolvimento e adicionada à branch.
- Políticas de leitura de messages e attachments agora exigem participação ativa na conversa. O perfil de TI mantém acesso às áreas administrativas e aos eventos de auditoria permitidos, mas não recebe acesso transversal ao conteúdo das mensagens ou aos metadados dos anexos.
- RPC add_conversation_member agora bloqueia o 51º participante e usa bloqueio da linha da conversa (FOR UPDATE) para serializar inclusões concorrentes.
- Grants da RPC de inclusão foram reafirmados: sem execução por PUBLIC/anon, execução apenas por authenticated.
- Migration `20261201190000_chatp_document_attachments.sql` aplicada: bucket de anexos privado, 10 MB, allowlist de formatos e políticas Storage de participante ativo.
- RPC `create_message_with_attachment` configurada como `SECURITY INVOKER`; execução concedida a `authenticated`, negada a `anon` e `PUBLIC`; tabela `attachments` adicionada à publicação Realtime.
- Upload ocorre direto do navegador para o Storage. O banco aplica 15 envios por funcionário/hora. O download só é autorizado quando `scan_status = 'clean'`; falhas e arquivos pendentes continuam bloqueados.
- Migration `20261201155649_chatp_checklist_foundation_source.sql` alinhada ao histórico Supabase: estado do scanner, rate limiter, summary RPC SECURITY INVOKER e grants do `service_role` limitados a leitura de metadados e atualização das três colunas de scan.

## Verificações executadas

- supabase/tests/etapa_5_security_regression.sql: **PASSOU** no Supabase de desenvolvimento após a migration. O teste executa e reverte todos os dados.
- Cobertura: criação idempotente de conversa direta; recibos de entrega/leitura; isolamento de não participante; bloqueio de leitura de mensagens/anexos por conta de TI fora da conversa; criação de grupo com 50 participantes; rejeição do 51º participante; autorização de criador para remover membro; transferência de titularidade ao sair; arquivamento por exclusão do criador; proteção do último administrador; auditoria append-only; RLS/grants; oito RPCs; ausência de bucket público; ausência de contas fictícias residuais.
- Consulta posterior confirmou **zero** contas stage5-*@example.invalid remanescentes.
- As oito RPCs SECURITY DEFINER foram revisadas: verificam identidade/funcionário ativo e, quando aplicável, titularidade ou participação; usam search_path = ''; não são executáveis por anon. O Advisor ainda emite aviso genérico para RPCs desse tipo, mantido como exceção documentada para as operações que precisam gravar com RLS restritivo.
- Advisor de performance: quatro índices aparecem como não utilizados no ambiente de desenvolvimento. Não foram removidos porque o volume de dados e tráfego ainda não é representativo; remoção prematura pode prejudicar consultas futuras.

## Alertas e limitações documentados

- **Proteção contra senhas vazadas:** continua desativada no Supabase Free e permanece como risco pendente. Não foi marcada como resolvida.
- **RPCs SECURITY DEFINER:** oito avisos no Advisor; exceção revisada e documentada, com search_path vazio e EXECUTE negado a anon.
- **Anexos:** bucket privado e fluxo upload/download implementados; scanner ClamAV e endpoint autenticado estão no código. O serviço Render e variáveis `ANTIVIRUS_SCAN_URL`/`ANTIVIRUS_SCAN_TOKEN` ainda não estão configurados. Arquivos permanecem `pending/error`, sem download; não usar documentos sensíveis.
- **Autenticação por e-mail:** recuperação e convite ponta a ponta dependem de SMTP/Microsoft 365 configurado; não foram validados nesta execução.
- Não foi executado teste de intrusão externo nem teste de carga com volume representativo.

## Pendências de SQA

- Executar teste visual e Realtime com duas sessões independentes de navegador.
- Executar regressão de login/logout, sessão expirada, primeiro acesso, convite e recuperação com links individuais.
- Testar navegação por teclado, leitor de tela, contraste e responsividade em desktop/tablet/celular.
- Validar filtros e paginação da auditoria no navegador.
- Executar testes de carga e observar latência/consultas com volume representativo.
- Executar revisão independente das exceções de segurança e teste de intrusão antes de produção.
- CI do commit 99764b3: **PASSOU** — npm audit (high), TypeScript, ESLint e build de produção. Evidência: https://github.com/otaviosferreira/chatp/actions/runs/45950483534.
- Preview Vercel do commit 99764b3: **READY** — https://chatp-11zqjmrow-otavioferreira-5984s-projects.vercel.app.

**Status da Etapa 5:** parcialmente validada. Os controles de banco e a regressão SQL passaram; a etapa não pode ser encerrada enquanto os testes de navegador, acessibilidade, carga, CI e revisão independente estiverem pendentes.


## Atualização de verificação — 30/11/2026

- O histórico de migrations do Supabase confirma as sete migrations do produto e a versão `20261127060858` da Etapa 5.
- Consulta somente leitura no banco: **0** tabelas públicas sem RLS; **4** políticas em `messages`/`attachments`; **0** contas `stage5-*@example.invalid` residuais; **0** funções `SECURITY DEFINER` executáveis por `anon`; **0** buckets públicos.
- O Supabase Security Advisor continua apontando **8** RPCs `SECURITY DEFINER` executáveis por `authenticated` e o aviso de proteção contra senhas vazadas desativada. Os controles e a justificativa das RPCs permanecem documentados; os alertas não foram tratados como resolvidos.
- O Advisor de performance continua apontando **4** índices sem uso observado em desenvolvimento. Nenhum índice foi removido sem tráfego representativo.
- O head atual observado da branch é `65fa2f44b625cb2560e40f2c9f2344b11dcadca3`. Seu Preview Vercel está **READY** e executou ESLint + `next build`: https://chatp-m5drb85e0-otavioferreira-5984s-projects.vercel.app.
- A execução completa do GitHub Actions registrada acima pertence ao commit `99764b3`, não ao head atual `65fa2f4`. O status combinado do head atual mostra o check Vercel bem-sucedido; não foi confirmada nova execução completa de npm audit/TypeScript/ESLint/build no mesmo head.
- Testes visuais, Realtime em duas sessões, acessibilidade, carga, testes de intrusão e fluxos de e-mail continuam pendentes.

**Status permanece:** Etapa 5 parcialmente validada; não liberar aceite final.


## Atualização de anexos — 01/12/2026

- Na verificação inicial dos anexos, o bucket `chat-attachments` tinha allowlist ampla de 9 MIME types. Essa configuração foi substituída pela migration de restrição descrita acima; a allowlist efetiva atual é PDF/JPEG.
- Três policies Storage confirmadas em `storage.objects`: INSERT/SELECT/DELETE somente para `authenticated`, com participação ativa; SELECT exige metadado em `public.attachments`.
- RLS de `public.attachments` permanece habilitada. Publicação `supabase_realtime` inclui a tabela `attachments`.
- RPC `create_message_with_attachment` verificada como `SECURITY INVOKER`; `authenticated` pode executar; `anon` e `PUBLIC` não podem.
- Teste estrutural `etapa_4_attachments_checks.sql` foi executado após a migration e passou.
- **Pendências:** teste real de envio/download com duas contas autenticadas em navegadores distintos, teste negativo de não participante, scanner antimalware e revisão independente. A checagem de assinatura não detecta malware e não equivale a antivírus.

**Status:** função de anexar documentos habilitada no ambiente Preview; liberação segura para documentos corporativos sensíveis e produção ainda depende do scanner e dos testes ponta a ponta.


## Atualização de formatos permitidos — 01/12/2026

- A migration `20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql` foi aplicada no Supabase de desenvolvimento.
- O bucket `chat-attachments` permanece privado, com limite de 10.485.760 bytes e allowlist efetiva exata: `application/pdf` e `image/jpeg`.
- Novos metadados de anexos são protegidos por trigger; a RPC `create_message_with_attachment` aceita somente `.pdf` + `application/pdf` e `.jpg`/`.jpeg` + `image/jpeg`.
- A policy de leitura também exige o formato aprovado, participação ativa e `scan_status = 'clean'`; anexos legados em outros formatos não são apagados, mas o download é bloqueado.
- Interface e scanner conferem extensão/MIME e assinatura básica. Isso não equivale a antivírus; Render e variáveis Vercel do scanner continuam pendentes.
- Consulta de verificação confirmou bucket privado, dois MIME types, trigger ativo e policy de leitura restrita. Os testes `etapa_4_attachments_checks.sql` e `etapa_6_checklist_security_structure.sql` passaram.
- **Pendentes:** testar PDF/JPEG válidos, extensões/MIME/assinaturas adulterados, formatos não permitidos, limite acima de 10 MB, EICAR no ClamAV implantado, upload/download com duas contas e bloqueio de terceiro usuário.

**Decisão de produto:** por orientação explícita do responsável, a allowlist atual é PDF/JPEG. Os documentos e roteiro SQA foram alinhados.

## Atualização checklist geral — 01/12/2026

- Migration de origem do hardening da Etapa 6 alinhada ao histórico aplicado: `20261201155649_chatp_checklist_foundation_source.sql`.
- Quatro scripts foram executados no Supabase de desenvolvimento sem erro: `etapa_4_chat_checks.sql`, `etapa_4_attachments_checks.sql`, `etapa_5_security_regression.sql` e `etapa_6_checklist_security_structure.sql`. Os scripts de dados de regressão usam identidades fictícias e ROLLBACK.
- Teste estrutural atual verifica: RLS em todas as tabelas públicas; bucket privado; download somente após scan limpo; limite de upload; grants da função de scanner; grants da RPC; RLS e Realtime; rate-limit sem leitura direta por clientes; inexistência de contas fictícias residuais.
- O rate limiter limita upload a 15 arquivos/hora por funcionário e usa advisory lock. O Storage só libera leitura para anexos marcados `clean`.
- Scanner ClamAV: serviço e integração implementados no repositório, com verificação de idade de assinaturas, execução sem root, atualização periódica, bloqueio fail-closed, capacidade limitada e script EICAR. CI agora valida sintaxe e constrói imagem Docker.
- **Não operacional ainda:** criar/sincronizar o Blueprint no Render, inserir a chave Supabase secreta apenas no Render, copiar o token gerado para `ANTIVIRUS_SCAN_TOKEN` na Vercel Preview e informar `ANTIVIRUS_SCAN_URL`. O Preview ainda não possui esses dois envs; EICAR real e dois navegadores continuam pendentes.
- Foi adicionado o script `scripts/backup-supabase.sh` para dump PostgreSQL 17 criptografado com age. Não executado: exige URL DB, chave pública age, transferência para destino externo e teste de restore. Dump lógico não inclui binários Storage.
- Foram adicionados os documentos `docs/OPERACAO-RETENCAO-BACKUP-LGPD.md` e `docs/ETAPA-6-TESTES-MANUAIS.md`; são roteiro/minuta, não aprovação formal.
- A CI inclui verificação do script EICAR e build do container ClamAV; execução do workflow no head final ainda precisa ficar verde antes de aceite.
