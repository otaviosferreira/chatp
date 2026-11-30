# Etapa 5 — SQA, segurança e regressão

**Projeto:** ChatP  
**Branch de validação:** feat/etapa-4-comunicacao  
**Ambiente:** Supabase de desenvolvimento + Vercel Preview  
**Atualização:** 27/11/2026  
**Dados:** identidades fictícias @example.invalid; transações de teste revertidas.

## Correções aplicadas

- Migration 20261127060858_etapa_5_hardening_rls_grupos.sql aplicada no Supabase de desenvolvimento e adicionada à branch.
- Políticas de leitura de messages e attachments agora exigem participação ativa na conversa. O perfil de TI mantém acesso às áreas administrativas e aos eventos de auditoria permitidos, mas não recebe acesso transversal ao conteúdo das mensagens ou aos metadados dos anexos.
- RPC add_conversation_member agora bloqueia o 51º participante e usa bloqueio da linha da conversa (FOR UPDATE) para serializar inclusões concorrentes.
- Grants da RPC de inclusão foram reafirmados: sem execução por PUBLIC/anon, execução apenas por authenticated.

## Verificações executadas

- supabase/tests/etapa_5_security_regression.sql: **PASSOU** no Supabase de desenvolvimento após a migration. O teste executa e reverte todos os dados.
- Cobertura: criação idempotente de conversa direta; recibos de entrega/leitura; isolamento de não participante; bloqueio de leitura de mensagens/anexos por conta de TI fora da conversa; criação de grupo com 50 participantes; rejeição do 51º participante; autorização de criador para remover membro; transferência de titularidade ao sair; arquivamento por exclusão do criador; proteção do último administrador; auditoria append-only; RLS/grants; oito RPCs; ausência de bucket público; ausência de contas fictícias residuais.
- Consulta posterior confirmou **zero** contas stage5-*@example.invalid remanescentes.
- As oito RPCs SECURITY DEFINER foram revisadas: verificam identidade/funcionário ativo e, quando aplicável, titularidade ou participação; usam search_path = ''; não são executáveis por anon. O Advisor ainda emite aviso genérico para RPCs desse tipo, mantido como exceção documentada para as operações que precisam gravar com RLS restritivo.
- Advisor de performance: quatro índices aparecem como não utilizados no ambiente de desenvolvimento. Não foram removidos porque o volume de dados e tráfego ainda não é representativo; remoção prematura pode prejudicar consultas futuras.

## Alertas e limitações documentados

- **Proteção contra senhas vazadas:** continua desativada no Supabase Free e permanece como risco pendente. Não foi marcada como resolvida.
- **RPCs SECURITY DEFINER:** oito avisos no Advisor; exceção revisada e documentada, com search_path vazio e EXECUTE negado a anon.
- **Anexos:** não há bucket Storage configurado nem scanner antimalware real. Upload/download continuam bloqueados; nenhum arquivo é considerado verificado.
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
