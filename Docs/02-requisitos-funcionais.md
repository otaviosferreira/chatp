# 2. Requisitos funcionais

Os requisitos abaixo consolidam o comportamento identificado na implementação e nos documentos técnicos da branch feat/etapa-4-comunicacao. O status informa o que está implementado ou validado, sem confundir código existente com aceite final.

## 2.1 Autenticação e acesso

- **RF-001 — Login corporativo:** o sistema deve autenticar funcionários com e-mail e senha por Supabase Auth. **Status:** implementado na branch; testes de regressão de sessão ainda pendentes.
- **RF-002 — Bloqueio de conta inativa:** o sistema deve impedir que perfis sem status ativo acessem a área protegida. **Status:** implementado por verificações no servidor; completar regressão manual.
- **RF-003 — Ausência de auto cadastro:** a interface não deve disponibilizar cadastro público; criação de contas fica no fluxo administrativo. **Status:** interface sem auto cadastro; confirmar configuração global de signup no Supabase.
- **RF-004 — Primeiro acesso e recuperação:** o sistema deve permitir o fluxo de definição/recuperação de senha conforme o procedimento administrativo configurado. **Status:** implementado na branch; entrega de e-mail e teste ponta a ponta dependem da configuração do provedor.

## 2.2 Administração

- **RF-005 — Gerenciar funcionários:** administrador autorizado deve cadastrar, editar, ativar e desativar perfis, conforme as validações do backend. **Status:** implementado na branch; regressão independente da Admin API pendente.
- **RF-006 — Proteger o último administrador:** o sistema deve impedir a desativação ou rebaixamento que deixe o ambiente sem administrador ativo. **Status:** migration e testes SQL registrados.
- **RF-007 — Consultar auditoria:** o painel de TI deve permitir consulta de eventos administrativos com filtros por período, usuário e ação, além de paginação. **Status:** implementado na branch; reteste visual pendente.
- **RF-008 — Consultar registros e configurações:** o painel deve apresentar registros da aplicação e diagnóstico de configuração sem revelar valores secretos. **Status:** páginas identificadas na branch; validação funcional pendente.
- **RF-009 — Gerenciar solicitações formais:** o sistema deve registrar solicitações com tipo, justificativa, referência e estado de acompanhamento. **Status:** tabela e telas presentes na branch; validar fluxo completo.

## 2.3 Conversas, mensagens e notificações

- **RF-010 — Conversa direta:** funcionário ativo deve poder iniciar conversa direta com outro funcionário ativo; a criação repetida deve ser idempotente. **Status:** implementação e teste SQL registrados como aprovados.
- **RF-011 — Conversa em grupo:** funcionário autorizado deve poder criar grupo nomeado, adicionar/remover membros conforme as regras e sair do grupo. **Status:** implementação e teste SQL registrados; revisão visual pendente.
- **RF-012 — Limite de participantes:** o sistema deve impedir grupo com mais de 50 participantes ativos. **Status:** regra e teste de regressão SQL registrados.
- **RF-013 — Enviar mensagem textual:** funcionário ativo participante da conversa deve enviar mensagem com até 10.000 caracteres. **Status:** implementado na branch; testes integrados em navegador pendentes.
- **RF-014 — Atualização em tempo real:** novas mensagens e recibos devem ser distribuídos aos participantes autorizados via Supabase Realtime. **Status:** implementação presente; teste com dois navegadores independentes pendente.
- **RF-015 — Recibos individuais:** o sistema deve registrar e apresentar estados de entrega e leitura por destinatário. **Status:** teste SQL registrado como aprovado; validação visual pendente.
- **RF-016 — Histórico progressivo:** o sistema deve carregar mensagens antigas em blocos de 50, utilizando cursor estável e preservando a posição de rolagem. **Status:** implementação presente; validação visual pendente.
- **RF-017 — Busca categorizada:** o usuário deve poder localizar funcionários, grupos e mensagens dentro do seu escopo autorizado. **Status:** implementação presente; debounce e paginação dos resultados ainda pendentes.
- **RF-018 — Notificação privada:** o sistema deve solicitar autorização do navegador mediante ação explícita e não deve expor o conteúdo da mensagem na notificação. **Status:** implementação presente; teste manual em diferentes navegadores pendente.

## 2.4 Documentos e anexos

- **RF-019 — Envio de documento:** o participante ativo deve poder anexar um arquivo PDF ou JPEG à mensagem/conversa. **Status:** fluxo implementado na branch, com bucket privado e limite de 10 MiB (10.485.760 bytes).
- **RF-020 — Tipos aceitos:** somente PDF (`.pdf`, `application/pdf`) e JPEG (`.jpg`/`.jpeg`, `image/jpeg`). **Status:** regra implementada na interface, Storage, RPC, trigger do banco, política de download e scanner; testes estruturais do Supabase passaram. Testes manuais com arquivos reais ainda pendentes.
- **RF-021 — Limite de tamanho:** o documento deve respeitar o máximo de 10 MiB (10.485.760 bytes). **Status:** limite configurado no bucket e validado pela RPC de registro de anexo.
- **RF-022 — Download protegido:** somente participante ativo da conversa deve conseguir baixar o documento associado. **Status:** políticas Storage/RLS presentes; teste ponta a ponta com duas contas e tentativa de terceiro usuário pendentes.
- **RF-023 — Varredura antimalware:** arquivos devem ser verificados por scanner real antes de serem considerados seguros. **Status:** serviço ClamAV implementado em scanner/server.js, com blueprint Render e endpoint de integração na aplicação; implantação, configuração das variáveis, health check e teste real de arquivos limpos/infectados ainda não foram comprovados. Não considerar concluído até validar o fluxo completo.

## 2.5 Auditoria e governança

- **RF-024 — Registro de eventos:** ações administrativas e eventos de governança relevantes devem gerar registros rastreáveis. **Status:** tabela e chamadas de auditoria presentes na branch.
- **RF-025 — Trilha append-only:** a aplicação não deve permitir alteração ou exclusão de registros de auditoria. **Status:** triggers e testes SQL documentados.
- **RF-026 — Isolamento de conteúdo:** usuários que não participam de uma conversa não devem consultar suas mensagens ou anexos; o papel de TI não deve ignorar essa regra por padrão. **Status:** hardening RLS e regressão SQL documentados.
- **RF-027 — Solicitação formal:** funcionário deve poder registrar uma solicitação com justificativa e referência; TI deve acompanhar o estado. **Status:** modelagem e interface presentes; aceite do fluxo completo pendente.

## 2.6 Observações de gestão dos requisitos

1. Requisitos RF-001 a RF-027 são identificadores desta documentação consolidada. Use os mesmos códigos nos slides, Issues e evidências.
2. O código existente na branch não implica que todos os critérios de aceitação estejam aprovados.
3. Qualquer mudança nos tipos de anexo deve ser aprovada pelo PO e refletida no README, nesta documentação, nas constraints, no Storage e nos testes.
4. Não marcar RF-023 como concluído até que o scanner esteja configurado, execute análise real e tenha resultado verificável.


## 2.7 Identidade visual e preferências de interface

- **RF-028 — Marca institucional:** a interface deve apresentar o wordmark **Kalunga** de forma consistente nas telas de login, conversas, solicitações e administração. **Status:** markup e estilos atualizados na branch `feat/identidade-kalunga-tema`; revisão visual manual pendente.
- **RF-029 — Alternância de tema:** o usuário deve poder alternar globalmente entre modo escuro e modo claro, com modo escuro como padrão inicial. **Status:** controle global e tokens CSS implementados na branch; teste manual em todas as áreas pendente.
- **RF-030 — Persistência de tema:** a preferência escolhida deve permanecer após recarregar a página por meio do armazenamento local do navegador; falha de armazenamento não deve impedir a troca durante a sessão. **Status:** implementado com `localStorage` e fallback; validação em navegadores diferentes pendente.
