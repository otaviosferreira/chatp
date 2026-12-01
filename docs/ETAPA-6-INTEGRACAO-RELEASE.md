# Etapa 6 — Integração, aceite e preparação de release

**Atualizado em:** 01/12/2026  
**Repositório:** `otaviosferreira/chatp`  
**Branch de integração em validação:** `feat/etapa-4-comunicacao`  
**Supabase:** `chatapp-dev` (`xspfkbqfjgklqplkevfx`)  
**Vercel:** projeto `chatp`

## Situação

**Etapa 6 em preparação. Release não autorizado e não executado.** PRs #71–#75 continuam abertas/Draft. #71, #72, #73 e #74 aparecem mergeable=true; #75 permanece mergeable=false e requer reconciliação. Nenhum merge ou deployment Production foi executado.

## Estado das PRs

| PR | Escopo | Estado observado |
|---|---|---|
| [#71](https://github.com/otaviosferreira/chatp/pull/71) | Etapa 2 — autenticação | Draft/open, mergeable=true, base `main` |
| [#72](https://github.com/otaviosferreira/chatp/pull/72) | Etapa 3 — administração | Draft/open, mergeable=true, base Etapa 2 |
| [#73](https://github.com/otaviosferreira/chatp/pull/73) | Etapa 1 — hardening | Draft/open, mergeable=true, base `main` |
| [#74](https://github.com/otaviosferreira/chatp/pull/74) | Etapa 4 — comunicação e refinamentos | Draft/open, mergeable=true, branch ativa de integração |
| [#75](https://github.com/otaviosferreira/chatp/pull/75) | Primeiro acesso com senha temporária | Draft/open, mergeable=false; reconciliar com #72/#74 |

## Evidências técnicas

- CI completa do head `6370c80` passou em `npm audit`, sintaxe do scanner/EICAR, build Docker ClamAV, TypeScript, ESLint e Next build. Evidência: https://github.com/otaviosferreira/chatp/actions/runs/46688286171.

- Histórico Supabase inclui `20261127060858` (hardening de grupos), `20261201131522` (anexos), `20261201155649` (checklist geral) e `20261201172707` (restrição PDF/JPEG); arquivos-fonte correspondentes estão na branch.
- RLS estrutural: zero tabelas públicas sem RLS; tabela privada de rate limit com RLS e sem leitura direta por clientes.
- Bucket `chat-attachments` privado, 10 MiB, exatamente 2 MIME types (`application/pdf` e `image/jpeg`). Download permitido somente para participante ativo, com formato aprovado e `scan_status = 'clean'`.
- Rate limit: 15 uploads/hora por funcionário; tabela privada protegida.
- RPC de resumo da caixa de entrada é SECURITY INVOKER e retorna contagem integral de não lidas.
- Papel `service_role` pode ler metadados de anexos e atualizar somente `scan_status`, `scanned_at`, `scan_engine`.
- Quatro scripts SQL (Etapa 4, anexos, Etapa 5 e checklist estrutural Etapa 6) executados sem erro no Supabase de desenvolvimento; os testes estruturais de anexos/checklist confirmam allowlist PDF/JPEG, trigger, RPC, policy de leitura e limite. Os cenários com usuários usam dados fictícios e rollback.
- CI anterior do commit `99764b3` passou audit, TypeScript, ESLint e build. A CI atual também foi ampliada para syntax check do scanner, script EICAR e build do container Docker; aguarda resultado final do head.
- O scanner ClamAV está implementado no repositório, mas Render e env vars do Preview ainda não foram provisionados. Não declarar o scanner operacional.
- Último Preview Vercel READY: https://chatp-8eczxarlp-otavioferreira-5984s-projects.vercel.app, commit `a28f23d` (inclui o código funcional; commits seguintes foram documentação/alinhamento das fontes). O novo build Vercel do commit `6370c80` foi bloqueado pela cota `build-rate-limit` do plano, não por erro de compilação.

## Bloqueios manuais e operacionais

1. Executar `docs/ETAPA-6-TESTES-MANUAIS.md` com duas contas independentes: auth, chat, grupos, Realtime, recibos, pesquisa, anexos PDF/JPEG, rejeição de formatos não permitidos, admin, acessibilidade e smoke tests.
2. Implantar o Blueprint `render.yaml` no Render; o plano `1c-2g` corresponde a 1 CPU/2 GB e é pago. Inserir chave Supabase secreta somente no Render e deixar o Render gerar `SCANNER_API_TOKEN`.
3. Cadastrar `ANTIVIRUS_SCAN_URL` e `ANTIVIRUS_SCAN_TOKEN` no Preview da Vercel (usar mesmo token do Render); testar `/health`, EICAR e fluxo real com duas contas.
4. Configurar transporte corporativo Microsoft 365 para convite/recuperação; não foi integrado provedor de terceiros.
5. TI/Jurídico aprovar retenção, transferência internacional (Supabase em Ohio), MFA, acesso administrativo e notificações.
6. Executar backup PostgreSQL criptografado com script `scripts/backup-supabase.sh`, exportar objetos Storage separadamente e testar restore em projeto isolado. Nada disso foi executado; exige URL de banco e chave age do operador.
7. SQA independente executar pentest, carga, acessibilidade e revisar avisos Security Advisor, incluindo proteção contra senhas vazadas desativada no plano Free.

## Sequência de integração

1. Revisar/aprovar #71 e #73; reconciliar migrations e CI.
2. Integrar #72 sobre a autenticação consolidada.
3. Reconciliar #75 com #72/#74 sem reverter correções de primeiro acesso.
4. Atualizar #74 sobre a base consolidada; resolver conflitos e executar CI/migrations/regressões.
5. Executar testes manuais/E2E, acessibilidade, desempenho e revisão de segurança; anexar evidências às Issues.
6. Fazer aceite funcional e de segurança; revisar env vars, domínio, callbacks Auth, backup e rollback.
7. Somente após autorização explícita, preparar e promover Production.

## Critérios de saída

- PRs integradas na ordem acordada, sem conflitos e com revisão registrada.
- CI verde no commit exato candidato a release.
- Migrations e regressões aprovadas no ambiente correto.
- Testes funcionais, segurança, acessibilidade e desempenho aprovados.
- Políticas e variáveis aprovadas/configuradas sem exposição de segredos.
- Aceite do responsável e autorização explícita para Production.

**Regra:** até cumprir estes critérios, a aplicação permanece em Preview. Este documento não autoriza merge ou release.