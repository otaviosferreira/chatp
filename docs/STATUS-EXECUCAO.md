# Status de execução — ChatP

**Atualizado em:** 01/12/2026 — checklist geral  
**Repositório:** otaviosferreira/chatp  
**Branch em validação:** `feat/etapa-4-comunicacao`  
**Supabase:** chatapp-dev (`xspfkbqfjgklqplkevfx`) — `ACTIVE_HEALTHY`, PostgreSQL 17.12  
**Vercel:** projeto `chatp`

## Resumo por etapa

| Etapa | Situação | Evidência / pendências |
|---|---|---|
| 1 — Fundação e segurança | Hardening estrutural aplicado; aceite pendente | RLS em todas as tabelas públicas; rate limit de uploads, bucket privado e download apenas após scan limpo. Proteção contra senhas vazadas continua desativada no Free. Scanner ClamAV em código, não implantado. PR #73 aberta. |
| 2 — Autenticação | Implementada parcialmente validada | Login confirmado pelo responsável. Ainda faltam regressão de logout/sessão expirada/primeiro acesso e teste de entrega de e-mail. SMTP/Microsoft 365 não configurado. PR #71 aberta. |
| 3 — Administração | Implementada; validação manual parcial | Responsável reportou cadastro fictício, edição, permissões, desativação, filtros/paginação e bloqueio de não-admin testados. Regressão independente e validação das operações Admin API ainda pendentes. PR #72 aberta. |
| 4 — Comunicação | Código implementado; aceite manual pendente | Conversas/grupos, Realtime, recibos, histórico, pesquisa full-text com debounce e paginação, total integral de não lidas; upload Storage privado com rate limit, somente PDF/JPEG (10 MB) e bloqueio até scan limpo. Testes SQL passaram. Render/segredos do scanner e E2E em duas sessões ainda pendentes. PR #74 Draft. |
| 5 — SQA e segurança | **Parcialmente validada** | Regressões SQL Etapas 4, anexos, 5 e checklist estrutural 6 executadas sem erro. Testes de navegador, acessibilidade, carga, scanner EICAR implantado e revisão/pentest independentes ainda pendentes. |
| 6 — Integração e entrega | **Código e documentos preparados; release bloqueado** | Adicionados roteiro de testes manuais, minuta de retenção/LGPD e script de backup criptografado. PRs #71–#75 continuam Draft/open; #75 mergeable=false. Sem aceite ou autorização de Production. |

## Pull requests observadas

- [PR #71 — Etapa 2: autenticação](https://github.com/otaviosferreira/chatp/pull/71) — Draft, aberta, base `main`.
- [PR #72 — Etapa 3: administração](https://github.com/otaviosferreira/chatp/pull/72) — Draft, aberta, baseada na branch da Etapa 2.
- [PR #73 — Etapa 1: hardening e verificações](https://github.com/otaviosferreira/chatp/pull/73) — Draft, aberta, base `main`.
- [PR #74 — Etapa 4: comunicação](https://github.com/otaviosferreira/chatp/pull/74) — Draft, aberta, mergeable=true no head desta atualização.
- [PR #75 — primeiro acesso com senha temporária](https://github.com/otaviosferreira/chatp/pull/75) — Draft, aberta, mergeable=false. Reconciliar com #72/#74 antes da integração.

Nenhuma dessas PRs foi mesclada nesta execução. Nenhum deploy Production foi feito.

## Evidências técnicas do checklist geral

- Histórico Supabase inclui `20261127060858` (hardening grupos), `20261201131522` (anexos), `20261201155649` (checklist geral) e `20261201172707` (allowlist PDF/JPEG). Os arquivos fonte dessas migrations estão na branch de integração.
- [Migration de hardening](../supabase/migrations/20261127060858_etapa_5_hardening_rls_grupos.sql) limita leitura de mensagens/anexos a participantes ativos e serializa adições de membros para respeitar o limite de 50.
- [Teste de regressão SQL](../supabase/tests/etapa_5_security_regression.sql) documentado como aprovado com identidades fictícias e `ROLLBACK`.
- Consulta estrutural: 0 tabelas públicas sem RLS; tabela privada de rate limit protegida; 0 contas fictícias residuais; RPCs de anexos e resumo como SECURITY INVOKER; scanner com grants limitados às colunas de scan; bucket privado e policies com rate limit + scan limpo; Realtime de attachments habilitado.
- [GitHub Actions — execução 45950483534](https://github.com/otaviosferreira/chatp/actions/runs/45950483534): CI completa histórica passou no commit `99764b3`. A nova CI no head atual também constrói o container ClamAV; aguarda confirmação final do workflow.
- Último Preview Vercel com estado `READY`: https://chatp-8eczxarlp-otavioferreira-5984s-projects.vercel.app (commit `a28f23d`, contendo o código funcional desta implementação; commits posteriores alteraram documentação e nomes-fonte de migration). A tentativa Vercel para o head de documentação `6370c80` recebeu bloqueio de cota `build-rate-limit`, não erro de compilação. CI GitHub Actions do head `6370c80` passou: https://github.com/otaviosferreira/chatp/actions/runs/46688286171 (npm audit, sintaxe do scanner, Docker build ClamAV, TypeScript, ESLint e Next build).

## Alertas e pendências que permanecem

1. Supabase Security Advisor: proteção contra senhas vazadas continua desativada no plano Free.
2. Supabase Security Advisor: oito avisos genéricos de RPCs `SECURITY DEFINER`; funções revisadas, `search_path = ''` e sem execução para `anon`, mas a exceção exige aprovação formal.
3. Advisor de performance: quatro índices não utilizados no ambiente de desenvolvimento. Não remover sem tráfego representativo e comparação dos planos.
4. Bucket e fluxo upload/download implementados; scanner ClamAV está em código, mas Render e variáveis do Preview ainda não configurados. Arquivos seguem bloqueados até scan limpo.
5. Recuperação e convites por e-mail dependem de SMTP/Microsoft 365.
6. Testes manuais com duas sessões independentes, persistência após reload/reconexão, acessibilidade, responsividade e envio/download de documento continuam pendentes.
7. Testes de carga, pentest independente e aceite formal dos alertas ainda pendentes.
8. Nenhum teste de intrusão independente foi executado.
9. `ANTIVIRUS_SCAN_URL` e `ANTIVIRUS_SCAN_TOKEN` ainda precisam ser criadas no Preview após sincronizar o serviço Render; a chave Supabase secreta do scanner fica somente no serviço Render. `SUPABASE_SECRET_KEY` Preview é necessária às rotas Admin API.
10. A senha temporária compartilhada/fraca descrita na PR #75 é exclusiva da demo e não é aceitável para produção.

## Documentos

- [Etapa 5 — SQA e segurança](./ETAPA-5-SQA-SEGURANCA.md)
- [Etapa 6 — integração e preparação de release](./ETAPA-6-INTEGRACAO-RELEASE.md)

## Regra de publicação

Nenhum merge, alteração de Production ou fechamento de Issues será feito sem autorização explícita e sem evidências de aceite.

## Artefatos adicionados — 01/12/2026

- `supabase/migrations/20261201155649_chatp_checklist_foundation_source.sql`: rate limit, estado do scanner, download apenas após scan limpo, grants restritos do scanner, resumo integral de não lidas.
- `supabase/migrations/20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql`: bucket com MIME restrito a PDF/JPEG, trigger/RPC de validação e bloqueio de download dos anexos legados fora dos formatos permitidos.
- `scanner/`: ClamAV em container, atualização de assinaturas, health check, integração autenticada, bloqueio fail-closed e script EICAR. Serviço Render ainda não provisionado.
- `scripts/backup-supabase.sh` e `scripts/backup-storage.mjs` (`npm run backup:storage`): backup de PostgreSQL e de objetos binários do bucket privado, ambos criptografados com age e checksum; não executados por exigirem segredos do operador.
- `docs/ETAPA-6-TESTES-MANUAIS.md`: roteiro de validação para duas contas, auth, chat, anexos, admin, acessibilidade e smoke tests.
- `docs/OPERACAO-RETENCAO-BACKUP-LGPD.md`: minuta operacional para TI/Jurídico; não constitui aprovação formal.
- Todas as 70 Issues abertas foram conferidas por estado; nenhuma foi fechada, porque os testes de aceite ainda não foram executados.

**Estado real:** implementação ampliada no código e banco de desenvolvimento; validação manual, implantação/segredos do scanner, decisões organizacionais, revisão independente e release ainda pendentes.

## Sincronização de Issues e documentos — 01/12/2026

- Issues #36, #37, #40, #43, #45, #57 e #65 foram atualizadas com o contrato PDF/JPEG, evidências de implementação e testes ainda pendentes. Todas permanecem abertas; nenhuma foi fechada.
- README e documentação consolidada em `Docs/` foram alinhados: visão geral, RF, RNF, regras de negócio, casos de uso, critérios de aceitação, arquitetura, matriz de rastreabilidade, checklist de slides e pendências/decisões.
- Registros técnicos em `docs/` foram alinhados: Etapa 4, Etapa 5/SQA, Etapa 6/entrega, integração/release, testes manuais, status e README do scanner.
- Regra vigente: somente PDF (.pdf / application/pdf) e JPEG (.jpg/.jpeg / image/jpeg), até 10 MiB. Formatos legados diferentes continuam armazenados, mas sem download permitido.
- Supabase confirmou bucket privado, allowlist de dois MIME types, trigger, RPC e policy de leitura; os testes SQL estruturais de anexos e checklist de segurança passaram.
- PR #74 permanece Draft/open e mergeable no momento da consulta. Consulte a PR para obter o SHA mais recente da branch.
- O check Vercel desse head está bloqueado por `api-deployments-free-per-day`/limite de deployments do plano, não por erro de compilação. O último Preview da interface que ficou READY é o commit `0341ac1`; o head mais recente não tem build/CI completo confirmado nesta atualização.
- Continuam pendentes testes manuais com arquivos reais e duas contas, acesso negado a terceiro, scanner ClamAV implantado e operacional, EICAR no Render e aceite SQA independente.


## Atualização — identidade visual Kalunga e temas — 01/12/2026

- **Branch:** `feat/identidade-kalunga-tema`.
- **PR:** [#77 — Identidade visual Kalunga e temas claro/escuro](https://github.com/otaviosferreira/chatp/pull/77), Draft/open, base `feat/etapa-4-comunicacao`; sem merge e sem deploy em Production.
- **Commit do head registrado:** `33849d246cd0fc803a7df6ea743be51233e86b13`.
- **Implementado:** wordmark Kalunga nas telas; identidade monocromática; tema escuro padrão; alternância global para modo claro; persistência da preferência em `localStorage`; fallback quando o armazenamento local falha; estilos temáticos para login, chat, modais e administração.
- **Gestão:** Issues #57 (UX) e #65 (Tech Lead) atualizadas e mantidas abertas. Documentos de visão geral, RF, critérios, pendências e testes manuais atualizados.
- **CI GitHub Actions:** execução [46713586357](https://github.com/otaviosferreira/chatp/actions/runs/46713586357) em andamento no head informado. Instalação, `npm audit` e sintaxe dos scripts concluídas com sucesso; build Docker, TypeScript, ESLint e Next.js ainda sem resultado final nesta atualização.
- **Validação manual:** ainda pendentes screenshots e testes nos modos escuro/claro para login, inbox, chat individual/grupo, modais e painéis; persistência após recarga/nova aba; contraste, teclado, leitor de tela e responsividade.
- **Preview Vercel:** URL atual desta PR ainda não confirmada. A liberação não deve ser presumida a partir da abertura da PR ou da execução da CI.

A alteração visual está implementada na branch, mas o aceite depende da conclusão da CI e dos testes manuais listados em `docs/ETAPA-6-TESTES-MANUAIS.md`.


## Resultado de validação da identidade visual — 01/12/2026, 15:27 (Bahia)

- A imagem original enviada foi adicionada ao projeto em `public/kalunga-logo.webp` e passou a ser usada como logotipo real nas áreas de login, conversas, solicitações e administração.
- O commit funcional com o logotipo, alternância de tema e estilos monocromáticos foi verificado pela CI [46714607153](https://github.com/otaviosferreira/chatp/actions/runs/46714607153): **sucesso** em auditoria de dependências, sintaxe do scanner, build Docker do ClamAV, TypeScript, ESLint e build Next.js de produção.
- O head atual da PR #77 (`e10ca3050a9bee0d3cc0ac120b557394c444c479`) também passou na CI [46714707282](https://github.com/otaviosferreira/chatp/actions/runs/46714707282), incluindo o build Next.js de produção.
- PR #77 permanece Draft/open e mergeable; nenhuma mesclagem foi feita.
- O Preview Vercel mais recente que foi possível consultar é anterior ao commit final e está com erro de lint referente à primeira versão do componente de tema. A tentativa de criar um novo Preview foi bloqueada pela cota diária do plano: `api-deployments-free-per-day` (HTTP 402; limite de 100 deployments/dia, nova tentativa liberada em aproximadamente 24 h). Nenhum link de Preview atualizado está disponível neste momento.
- **Ainda pendente:** teste manual visual em navegador desktop/celular, mudança de tema em todas as rotas, persistência após recarga/nova aba, contraste, navegação por teclado e leitor de tela. A CI não substitui esses testes.
