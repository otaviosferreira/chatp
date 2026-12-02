# Issue #20 — Testes dos fluxos de autenticação

Primeira entrega da Issue #20: validações de autenticação extraídas para um módulo testável e cobertas por testes automatizados no CI.

## Mudanças

| Arquivo | Mudança |
| --- | --- |
| `lib/auth/validation.ts` (novo) | `normalizeEmail`, `isValidEmail`, `MAX_EMAIL_LENGTH` e `resolveSiteUrl`. Funções puras, sem dependência do Supabase. |
| `app/login/actions.ts` | Usa `normalizeEmail` e `isValidEmail`, sem mudar o comportamento. |
| `app/login/recuperar-senha/actions.ts` | Usa os helpers; a escolha da URL base dos links de recuperação passou para `resolveSiteUrl`, com a mesma lógica. |
| `tests/auth-validation.test.mjs` (novo) | 9 testes com `node:test`: normalização, e-mails válidos e inválidos, e escolha da URL em Preview, produção, HTTPS obrigatório e desenvolvimento. |
| `package.json` | Script `npm test`. |
| `.github/workflows/ci.yml` | Etapa "Unit tests" executando `npm test`. |

Esta é uma refatoração sem mudança de comportamento: as mensagens de erro, os redirecionamentos e a resposta genérica que evita enumeração de contas continuam iguais. Não há alteração de banco nem de RLS.

## Verificação

- `npm test`: todos os testes passando.
- `npm run typecheck`, `npm run lint` (sem erros) e `npm run build`: OK.

## Pendente para fechar a #20

- Testes de integração de login/logout/convite com Supabase (exigem projeto de teste e segredos no CI).
- Padronização dos estados vazios e mensagens nas telas.
