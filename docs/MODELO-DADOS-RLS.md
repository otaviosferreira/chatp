# Modelo de dados e políticas de acesso — ChatP

**Data:** 01/12/2026  
**Base verificada:** migration `20261127060858_etapa_5_hardening_rls_grupos.sql` na branch `feat/identidade-kalunga-tema`.

> Este é um recorte conceitual das entidades confirmadas na migration consultada. Não deve ser tratado como ER completo do banco: todas as migrations e constraints precisam ser consolidadas antes do aceite final.

## Entidades confirmadas

- `profiles`: perfil/estado do funcionário; identificador associado ao usuário autenticado.
- `conversations`: conversa individual ou grupo, com criador e estado de arquivamento.
- `conversation_members`: associação entre conversa e funcionário, com quem adicionou, data de entrada e saída.
- `messages`: conteúdo de mensagens vinculado à conversa.
- `attachments`: metadados de anexos vinculados à conversa.

## Relacionamentos conceituais

```mermaid
erDiagram
  PROFILES ||--o{ CONVERSATION_MEMBERS : participates
  CONVERSATIONS ||--o{ CONVERSATION_MEMBERS : has_members
  CONVERSATIONS ||--o{ MESSAGES : contains
  CONVERSATIONS ||--o{ ATTACHMENTS : contains
  PROFILES ||--o{ CONVERSATIONS : creates
  PROFILES ||--o{ CONVERSATION_MEMBERS : adds
```

## Regras de integridade e autorização observadas

1. Mensagens e metadados de anexos são legíveis por usuário autenticado somente quando `private.is_conversation_member(conversation_id)` retorna verdadeiro.
2. A função `public.add_conversation_member(uuid, uuid)` exige funcionário ativo autenticado e criador da conversa.
3. A função rejeita conversa inexistente/arquivada, conversa que não seja grupo, membro inválido/inativo, auto-inclusão e membro já ativo.
4. Inclusões são serializadas com bloqueio da linha da conversa (`FOR UPDATE`) e o limite de 50 participantes ativos é aplicado antes do INSERT.
5. A função usa `SECURITY DEFINER` com `search_path = ''`, revoga execução de `PUBLIC` e `anon`, e concede execução somente a `authenticated`.
6. A política de leitura de metadados de anexos não concede, por si só, acesso ao objeto no Storage; a policy do bucket aplica controles próprios.

## Anexos

A política vigente documentada no projeto permite somente PDF (.pdf / application/pdf) e JPEG (.jpg/.jpeg / image/jpeg), até 10 MiB. O download depende de participação ativa e scan `clean`; bucket permanece privado. A implantação do serviço ClamAV e os testes E2E ainda estão pendentes.

## Itens necessários para completar o ER e o aceite

- Consolidar todas as migrations aplicadas e as migrations presentes na branch candidata.
- Extrair PKs, FKs, unique constraints, check constraints, índices e cardinalidades diretamente do schema atual.
- Mapear as tabelas de auditoria, solicitações, configurações e demais entidades administrativas.
- Revisar cada policy RLS por operação (SELECT/INSERT/UPDATE/DELETE) e papel.
- Executar testes com usuário anon, funcionário A, funcionário B, terceiro não participante e TI.
- Comparar o ER versionado com `pg_catalog` no projeto de desenvolvimento.

## Referência

- [Migration de hardening de grupos](../supabase/migrations/20261127060858_etapa_5_hardening_rls_grupos.sql)
- [Status de execução](./STATUS-EXECUCAO.md)
- [Contratos entre módulos](./CONTRATOS-MODULOS.md)
