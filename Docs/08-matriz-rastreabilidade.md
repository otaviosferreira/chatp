# 8. Matriz de rastreabilidade

A matriz conecta requisitos funcionais, casos de uso, critérios de aceitação e evidências. Ela permite que o professor acompanhe a relação entre o que o sistema deve fazer, o que foi implementado e como a equipe verificou.

| Requisito | Caso de uso | Critério(s) | Evidência principal |
|---|---|---|---|
| RF-001 a RF-004 | UC-001 | CA-001 a CA-003 | Login, sessão e rotas protegidas; regressão manual pendente |
| RF-005 a RF-009 | UC-002, UC-009, UC-010 | CA-004, CA-018 a CA-020 | Painel de TI, auditoria, solicitação; testes manuais pendentes |
| RF-010 | UC-003 | CA-005 | supabase/tests/etapa_4_chat_checks.sql |
| RF-011 e RF-012 | UC-004 | CA-007 e CA-008 | supabase/tests/etapa_4_chat_checks.sql e etapa_5_security_regression.sql |
| RF-013 a RF-015 | UC-005 | CA-009 e CA-010 | Testes SQL de mensagens/recibos; navegador pendente |
| RF-016 | UC-006 | CA-011 | app/app/conversas/[id]/chat-thread.tsx; validação visual pendente |
| RF-017 | UC-006 | CA-012 | app/app/conversas/page.tsx; testes de busca pendentes |
| RF-018 | UC-008 | CA-013 | app/app/conversas/[id]/chat-thread.tsx; validação manual pendente |
| RF-019 a RF-023 | UC-007 | CA-014 a CA-017 | Migration do Storage, policies e endpoint de scanner |
| RF-024 a RF-026 | UC-009 | CA-018 e CA-019 | audit_logs, página de auditoria e regressão SQL |
| RF-027 | UC-010 | CA-020 | Tela e tabela access_requests; teste de fluxo pendente |

## Rastreabilidade não funcional

| Requisito não funcional | Critério(s) | Evidência/como verificar |
|---|---|---|
| RNF-001 | CA-002, CA-003, CA-006 | RLS, rotas protegidas e teste com conta não participante |
| RNF-002 | CA-004, CA-006, CA-018 | Grants, policies e privilégios de RPC |
| RNF-003 | CA-001 a CA-004 | Sessão SSR, logout, expiração e proteção de rotas |
| RNF-004 | CA-018 | Triggers append-only e tentativa de UPDATE/DELETE |
| RNF-005 | CA-006 e CA-016 | Bucket privado e tentativa de acesso por terceiro |
| RNF-006 e RNF-007 | CA-014 a CA-017 | Teste de tipo/tamanho e serviço antimalware real |
| RNF-008 | CA-019 e roteiro SQA/UX | Viewports, teclado, foco, contraste e leitor de tela |
| RNF-009 | CA-019 | Filtros de data no fuso America/Sao_Paulo |
| RNF-010 | CA-021 | Workflow CI no commit exato |
| RNF-011 | CA-021 e revisão de release | Revisão de secrets, variáveis e scanner |

## Regras de negócio transversais

- RN-001 a RN-005 controlam elegibilidade, estado e papéis.
- RN-006 a RN-012 controlam conversas, grupos e participação.
- RN-013 a RN-018 controlam mensagens, recibos, busca e notificações.
- RN-019 a RN-023 controlam documentos e Storage; RN-021 define exclusivamente PDF/JPEG, com MIME e extensão correspondentes.
- RN-024 a RN-028 controlam auditoria e solicitações formais.

## Como usar a matriz nos slides

- O Líder Técnico deve usar os mesmos códigos RF e RNF desta documentação.
- DEV, SQA e UX devem escolher uma Issue real e associá-la aos RF/RNF tratados nela.
- A Issue utilizada deve ser a mesma nos quatro slides do respectivo integrante.
- A comparação entre resultado esperado e obtido deve apontar para um CA correspondente.
- Se um requisito ainda não estiver implementado ou validado, informar a situação e a evidência pendente; não marcar como concluído.

## Controle de mudanças

Quando um requisito mudar:
1. preservar o identificador se o comportamento continuar sendo o mesmo;
2. criar novo identificador se houver mudança material;
3. revisar casos de uso e critérios;
4. atualizar a matriz;
5. registrar aprovação do PO e impacto técnico.
