# Etapa 6 — Integração, aceite e preparação de release

**Atualizado em:** 30/11/2026  
**Repositório:** `otaviosferreira/chatp`  
**Branch de integração em validação:** `feat/etapa-4-comunicacao`  
**Head observado:** `65fa2f44b625cb2560e40f2c9f2344b11dcadca3`  
**Ambiente de banco:** Supabase `chatapp-dev` (projeto `xspfkbqfjgklqplkevfx`)  
**Ambiente de aplicação:** Vercel Preview do projeto `chatp`

## Situação

**Etapa 6 iniciada como preparação. Release não autorizado e não executado.**

A PR #74 permanece Draft e aberta, sem merge. As PRs #71, #72, #73 e #75 também permanecem abertas e Draft. Nenhum deployment Production foi criado ou promovido nesta execução.

## Estado integrado observado

| PR | Escopo | Estado observado |
|---|---|---|
| [#71](https://github.com/otaviosferreira/chatp/pull/71) | Etapa 2 — autenticação | Draft, aberta, base `main` |
| [#72](https://github.com/otaviosferreira/chatp/pull/72) | Etapa 3 — administração | Draft, aberta, baseada na branch da Etapa 2 |
| [#73](https://github.com/otaviosferreira/chatp/pull/73) | Etapa 1 — hardening e verificações | Draft, aberta, base `main` |
| [#74](https://github.com/otaviosferreira/chatp/pull/74) | Etapa 4 — comunicação e refinamentos | Draft, aberta, baseada na branch da Etapa 3 |
| [#75](https://github.com/otaviosferreira/chatp/pull/75) | Primeiro acesso com senha temporária | Draft, aberta; GitHub reporta `mergeable=false` |

A PR #75 precisa de reconciliação explícita com as alterações já incorporadas à branch da PR #74. Não mesclar as duas sequências sem comparar os patches e os fluxos de primeiro acesso.

## Evidências técnicas existentes

- O Supabase está em estado `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- O histórico do banco contém sete migrations do produto, incluindo `20261127060858_etapa_5_hardening_rls_grupos`.
- A regressão SQL da Etapa 5 está documentada como aprovada com identidades fictícias e `ROLLBACK`.
- Consulta estrutural somente leitura em 30/11: zero tabelas públicas sem RLS; quatro políticas em `messages`/ `attachments`; zero contas fictícias `stage5-*@example.invalid` residuais; zero funções `SECURITY DEFINER` executáveis por `anon`; zero buckets públicos.
- GitHub Actions do commit `99764b3f79100ccfe183c55533139cf539ef620c`: job `validate` concluído com sucesso em todos os passos — instalação, `npm audit --audit-level=high`, TypeScript, ESLint e build.
- O Preview mais recente observado para o head `65fa2f4` está `READY`: [abrir Preview](https://chatp-m5drb85e0-otavioferreira-5984s-projects.vercel.app). O build do Vercel executou ESLint e `next build`. Isso não prova os testes de navegador nem repete a auditoria e o typecheck da execução anterior.

## Bloqueios para encerrar a Etapa 5

1. Realtime e persistência entre duas sessões independentes, incluindo reload e reconexão.
2. Regressão dos fluxos de autenticação, logout, sessão expirada, primeiro acesso e recuperação.
3. Validação visual de conversas, grupos, botões X, retorno à lista, painel de TI e auditoria em desktop/tablet/celular.
4. Acessibilidade por teclado, foco, contraste e leitor de tela.
5. Testes de carga com dados sintéticos representativos, medição de latência e inspeção de consultas.
6. Revisão independente de segurança/teste de intrusão.
7. SMTP/Microsoft 365 para comprovar convites e recuperação por e-mail.
8. Storage privado e scanner antimalware real antes de habilitar upload/download.

## Alertas de segurança e operação ainda abertos

- O Supabase Security Advisor continua apontando a proteção contra senhas vazadas desativada no plano Free.
- O Advisor aponta oito RPCs `SECURITY DEFINER` executáveis por `authenticated`. Elas foram revisadas, usam `search_path = ''` e não são executáveis por `anon`; a exceção continua registrada para aprovação formal, não considerada resolvida pelo Advisor.
- O Advisor de performance lista quatro índices não utilizados em desenvolvimento. Não remover sem tráfego representativo e comparação de planos.
- O Preview da Etapa 4 ainda precisa da configuração correta de `SUPABASE_SECRET_KEY` para operações administrativas que usam a Admin API; não copiar segredos para commits ou mensagens.
- Senha temporária compartilhada/fraca do fluxo da PR #75 é exclusivamente de demonstração e não pode ser usada em produção.

## Sequência obrigatória de integração

1. Revisar e aprovar separadamente as alterações das PRs #71 e #73, ambas destinadas a `main`; reconciliar migrations e CI antes de integrar.
2. Integrar a Etapa 3 (#72) somente após a base de autenticação (#71) estar consolidada e validada.
3. Comparar #75 com #72/#74 e resolver a divergência de primeiro acesso sem duplicar ou reverter correções.
4. Atualizar a branch da Etapa 4 (#74) sobre a base consolidada; resolver conflitos e executar novamente CI, migrations e regressão SQL.
5. Executar os testes manuais/E2E de duas contas, acessibilidade, responsividade, desempenho e revisão de segurança; anexar evidências às Issues.
6. Fazer aceite funcional e de segurança, revisar variáveis de ambiente, domínio, callbacks Auth, backup e procedimento de rollback.
7. Somente depois de aprovação explícita, preparar e promover uma versão Production; validar logs e fluxos pós-release.

## Critérios de saída da Etapa 6

- PRs integradas na ordem acordada, sem conflitos conhecidos e com revisão registrada.
- CI verde no commit exato candidato a release.
- Migrations aplicadas e verificadas no ambiente correto, com plano de rollback.
- Issues críticas fechadas apenas com evidência verificável.
- Testes funcionais, segurança, acessibilidade e desempenho aprovados.
- Segredos e variáveis configurados no ambiente correto e sem exposição.
- Aceite do responsável e autorização explícita para Production.

**Regra:** até cumprir todos os critérios, a aplicação permanece em Preview. Este documento organiza a integração; não declara aprovação nem autoriza merge ou release.
