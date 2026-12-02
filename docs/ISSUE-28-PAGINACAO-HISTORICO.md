# Issue #28 — Histórico e paginação de conversas

Registro das correções na paginação do histórico de mensagens da Etapa 4.

## Critérios de aceitação da issue

| Critério | Situação |
| --- | --- |
| Ordenação estável | Atendido. Consultas ordenam por `created_at DESC, id DESC` e o cursor usa o par `(created_at, id)`. |
| Paginação sem duplicatas | Atendido. O cursor é estritamente "mais antigo que" e a junção das páginas descarta ids repetidos (`prependUnique`). |
| Limites de consulta | Atendido. Cada página traz no máximo 50 mensagens (`MESSAGE_PAGE_SIZE`) + 1 linha de controle. |
| Autorização em cada página | Atendido. Todas as páginas são consultadas com o cliente do usuário, sujeitas ao RLS de `messages`, `message_receipts` e `attachments`. |

## Problemas encontrados no código existente

A branch `feat/etapa-4-comunicacao` já tinha o botão "Carregar mensagens anteriores", mas com estes defeitos:

1. **Recibos ausentes nas mensagens antigas.** `loadOlderMessages` buscava anexos, mas não `message_receipts`. Mensagens carregadas por paginação apareciam sem status de entrega/leitura.
2. **Botão sem resultado.** A existência de outra página era deduzida com `rows.length === 50`. Se a conversa tivesse exatamente 50 (ou 100, 150…) mensagens, o botão aparecia e não carregava nada.
3. **Cursor sem aspas.** O timestamp (`2026-11-25T02:55:10.123456+00:00`) era interpolado sem aspas no filtro `.or()` do PostgREST. Os valores agora vão entre aspas duplas e o cursor é validado.
4. **Rolagem ao inserir no topo.** A preservação da posição dependia do *scroll anchoring* do navegador, que o Safari não implementa. A posição agora é compensada explicitamente pela diferença de `scrollHeight`, em `useLayoutEffect`, antes da pintura.

## Mudanças

| Arquivo | Mudança |
| --- | --- |
| `lib/chat/history.ts` (novo) | `MESSAGE_PAGE_SIZE`, `olderThanFilter`, `takePage` (consulta `limite + 1`) e `prependUnique`. Funções puras, sem dependência do Supabase. |
| `app/app/conversas/[id]/page.tsx` | Primeira página usa `limit(MESSAGE_PAGE_SIZE + 1)` e `takePage`; `hasMoreInitialMessages` passa a ser exato. |
| `app/app/conversas/[id]/chat-thread.tsx` | Usa os helpers; carrega recibos das mensagens antigas; compensa a rolagem com `ref` na lista; não altera estado quando a página vem vazia. |
| `tests/chat-history.test.mjs` (novo) | 7 testes com `node:test`, incluindo simulação de 120 mensagens com timestamps repetidos percorridas em 3 páginas sem duplicatas nem lacunas. |
| `package.json` | Script `npm test`. |
| `.github/workflows/ci.yml` | Etapa "Unit tests" executando `npm test` no CI. |

Não houve alteração de banco, migrations ou políticas RLS.

## Verificação

Executado localmente (Node 22):

- `npm test`: 7/7 testes passando.
- `npm run typecheck`: sem erros.
- `npm run lint`: sem erros (3 avisos preexistentes em arquivos não alterados).
- `npm run build`: build de produção concluído.

## Teste manual sugerido (Preview)

1. Em uma conversa de teste, enviar 51 mensagens ou mais. Com exatamente 50, o botão não deve aparecer.
2. Abrir a conversa: devem aparecer as 50 mais recentes e o botão "Carregar mensagens anteriores".
3. Clicar no botão: as mensagens antigas aparecem no topo, sem repetir nenhuma, e a tela continua na mesma mensagem (testar também no Safari/iOS).
4. Conferir que as mensagens antigas do próprio usuário mostram "Entregue"/"Lida".
5. Com uma conta que não participa da conversa, confirmar que o acesso continua bloqueado.
