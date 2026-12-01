# Status de execução — ChatP

**Atualizado em:** 01/12/2026  
**Repositório:** otaviosferreira/chatp  
**Branch em validação:** `feat/etapa-4-comunicacao`  
**Supabase:** chatapp-dev (`xspfkbqfjgklqplkevfx`) — `ACTIVE_HEALTHY`, PostgreSQL 17.12  
**Vercel:** projeto `chatp`

## Resumo por etapa

| Etapa | Situação | Evidência / pendências |
|---|---|---|
| 1 — Fundação e segurança | Estrutura e RLS validados no banco | Bucket privado `chat-attachments` criado pela Etapa 4; scanner antimalware ainda pendente. Proteção contra senhas vazadas continua desativada no plano Free. PR #73 aberta. |
| 2 — Autenticação | Implementada parcialmente validada | Login confirmado pelo responsável. Ainda faltam regressão de logout/sessão expirada/primeiro acesso e teste de entrega de e-mail. SMTP/Microsoft 365 não configurado. PR #71 aberta. |
| 3 — Administração | Implementada; validação manual parcial | Responsável reportou cadastro fictício, edição, permissões, desativação, filtros/paginação e bloqueio de não-admin testados. Regressão independente e validação das operações Admin API ainda pendentes. PR #72 aberta. |
| 4 — Comunicação | Implementada em validação | Conversas, grupos, mensagens, Realtime, recibos, busca, histórico paginado e envio/download de documentos em bucket privado. Teste estrutural de Storage passou; duas sessões de navegador, scanner antimalware, reteste visual, debounce/paginação da busca e contagem de não lidas em volume pendentes. PR #74 aberta. |
| 5 — SQA e segurança | **Parcialmente validada** | Migration de hardening aplicada e regressão SQL documentada como PASSOU com rollback. Checagem estrutural atual: zero tabelas públicas sem RLS, zero usuário fictício residual, zero RPC SECURITY DEFINER executável por anon e zero bucket público. CI completa passou no commit 99764b3; navegador, acessibilidade, carga e revisão independente ainda pendentes. |
| 6 — Integração e entrega | **Preparação iniciada; release pendente** | Plano criado em [ETAPA-6-INTEGRACAO-RELEASE.md](./ETAPA-6-INTEGRACAO-RELEASE.md). PRs ainda abertas/Draft, reconciliação pendente, sem aceite final ou autorização de Production. |

## Pull requests observadas

- [PR #71 — Etapa 2: autenticação](https://github.com/otaviosferreira/chatp/pull/71) — Draft, aberta, base `main`.
- [PR #72 — Etapa 3: administração](https://github.com/otaviosferreira/chatp/pull/72) — Draft, aberta, baseada na branch da Etapa 2.
- [PR #73 — Etapa 1: hardening e verificações](https://github.com/otaviosferreira/chatp/pull/73) — Draft, aberta, base `main`.
- [PR #74 — Etapa 4: comunicação](https://github.com/otaviosferreira/chatp/pull/74) — Draft, aberta, branch `feat/etapa-4-comunicacao`; head observado `65fa2f4`.
- [PR #75 — primeiro acesso com senha temporária](https://github.com/otaviosferreira/chatp/pull/75) — Draft, aberta; GitHub reporta `mergeable=false`. Reconciliar com #72/#74 antes da integração.

Nenhuma dessas PRs foi mesclada nesta execução. Nenhum deploy Production foi feito.

## Evidências da Etapa 5

- Histórico de migrations do Supabase contém sete versões do produto, incluindo `20261127060858_etapa_5_hardening_rls_grupos`.
- [Migration de hardening](../supabase/migrations/20261127060858_etapa_5_hardening_rls_grupos.sql) limita leitura de mensagens/anexos a participantes ativos e serializa adições de membros para respeitar o limite de 50.
- [Teste de regressão SQL](../supabase/tests/etapa_5_security_regression.sql) documentado como aprovado com identidades fictícias e `ROLLBACK`.
- Consulta estrutural somente leitura em 30/11: 0 tabelas públicas sem RLS; 4 políticas de mensagens/anexos; 0 usuário `stage5-*@example.invalid` residual; 0 funções `SECURITY DEFINER` executáveis por `anon`; 0 buckets públicos. Em 01/12, o bucket privado `chat-attachments` foi criado e validado com três policies Storage, RPC invoker sem execução por anon/PUBLIC e Realtime de `attachments` habilitado.
- [GitHub Actions — execução 45950483534](https://github.com/otaviosferreira/chatp/actions/runs/45950483534): job `validate` terminou com sucesso no commit `99764b3`: instalação, `npm audit --audit-level=high`, TypeScript, ESLint e build.
- Preview mais recente observado para o head `65fa2f4`: [abrir Preview](https://chatp-m5drb85e0-otavioferreira-5984s-projects.vercel.app) — estado `READY`. O build Vercel executou ESLint e `next build`; isso não substitui CI completa no head mais recente nem testes de navegador.

## Alertas e pendências que permanecem

1. Supabase Security Advisor: proteção contra senhas vazadas continua desativada no plano Free.
2. Supabase Security Advisor: oito avisos genéricos de RPCs `SECURITY DEFINER`; funções revisadas, `search_path = ''` e sem execução para `anon`, mas a exceção exige aprovação formal.
3. Advisor de performance: quatro índices não utilizados no ambiente de desenvolvimento. Não remover sem tráfego representativo e comparação dos planos.
4. O bucket privado `chat-attachments` e o fluxo de upload/download estão implementados em Preview, com restrições de formato/tamanho e RLS. Scanner antimalware real ainda não existe; arquivos não são considerados verificados e documentos sensíveis/produção seguem bloqueados.
5. Recuperação e convites por e-mail dependem de SMTP/Microsoft 365.
6. Teste de Realtime com duas sessões independentes, persistência após reload e reconexão pendentes; inclui teste real de envio e download de documento por duas contas.
7. Acessibilidade, responsividade e testes de carga ainda pendentes.
8. Nenhum teste de intrusão independente foi executado.
9. A chave `SUPABASE_SECRET_KEY` precisa estar configurada no Preview correto para ações que usam Supabase Auth Admin API; não expor o valor em código ou mensagens.
10. A senha temporária compartilhada/fraca descrita na PR #75 é exclusiva da demo e não é aceitável para produção.

## Documentos

- [Etapa 5 — SQA e segurança](./ETAPA-5-SQA-SEGURANCA.md)
- [Etapa 6 — integração e preparação de release](./ETAPA-6-INTEGRACAO-RELEASE.md)

## Regra de publicação

Nenhum merge, alteração de Production ou fechamento de Issues será feito sem autorização explícita e sem evidências de aceite.
