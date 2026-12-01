# Contratos entre módulos — ChatP

**Data:** 01/12/2026  
**Referência:** `docs/ARQUITETURA-REFERENCIA.md`

## Princípios

- Cada módulo expõe operações de domínio, não acesso irrestrito ao banco.
- Identidade e autorização são verificadas no servidor e reforçadas por RLS.
- Dados retornados ao cliente devem ser mínimos para a tela/ação solicitada.
- Falhas são explícitas e seguras; não se convertem em sucesso silencioso.
- Regras de negócio não devem existir apenas no componente visual.

## Contratos por domínio

| Módulo | Entrada/ator | Responsabilidade | Regra de autorização | Persistência/saída |
|---|---|---|---|---|
| Identidade | Funcionário / TI | Login, sessão, primeiro acesso, recuperação e perfil | Sessão válida; domínio corporativo e estado da conta validados no servidor | Supabase Auth e perfil associado |
| Conversas | Funcionário autenticado | Criar/consultar conversas individuais e grupos | Participante ativo; não participante não lê mensagens ou metadados privados | PostgreSQL; eventos via Realtime |
| Mensagens | Participante da conversa | Enviar, consultar histórico e estados de leitura | RLS por participação e regras de estado | PostgreSQL; atualização Realtime |
| Administração | TI autorizado | Gerir funcionários, papéis, estado, auditoria e configurações | Papel administrativo validado no servidor; não permitir autoelevação nem remover último admin ativo | PostgreSQL/Admin API; trilha de auditoria |
| Anexos | Participante ativo | Enviar e baixar documentos | Somente PDF/JPEG até 10 MiB; download só para participante ativo e scan limpo | Bucket privado; metadados no PostgreSQL |
| Scanner | Serviço autenticado | Verificar arquivo e atualizar estado de varredura | Token de serviço; segredo somente server-side; falha deve bloquear download | Estado de scan associado ao anexo |
| Pesquisa | Funcionário autenticado | Pesquisar funcionários, grupos e mensagens | Resultados limitados ao escopo autorizado do usuário | Consultas indexadas/paginadas no PostgreSQL |

## Regras transversais

1. Não aceitar identificador de usuário/participante fornecido pelo cliente como prova de identidade.
2. Validar permissões antes de qualquer mutação administrativa ou de grupo.
3. Não disponibilizar objetos do Storage por bucket público.
4. Não permitir download enquanto estado de scan for `pending`, `error` ou `infected`.
5. Aplicar allowlist idêntica de arquivos na UI, backend, Storage, RPC/trigger, policy e scanner: PDF e JPEG, máximo 10 MiB.
6. Não registrar corpo de mensagem, senha, token ou conteúdo de arquivo em logs operacionais.
7. Operações críticas devem produzir auditoria sem permitir que o usuário final altere eventos arbitrariamente.

## Fluxos de falha

- Sessão ausente/expirada: negar operação protegida e solicitar autenticação.
- Usuário desativado: negar acesso mesmo que possua sessão antiga.
- Não participante: negar leitura de conversa, mensagem e anexo.
- Scanner indisponível/timeout/assinatura antiga: manter anexo indisponível para download.
- Tipo/tamanho/assinatura de arquivo inválidos: rejeitar upload.
- Ação administrativa sem papel adequado: negar no servidor e registrar tentativa conforme política.
- Falha de persistência: informar erro sem simular sucesso.

## Limites desta especificação

Este documento registra contratos de domínio e segurança observados na implementação/documentação. Não substitui os tipos/exportações reais do código, o diagrama ER derivado de todas as migrations, nem testes de integração. A revisão de código deve confirmar que cada contrato está refletido nos handlers, RPCs, policies e componentes atuais.
