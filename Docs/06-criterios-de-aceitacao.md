# 6. Critérios de aceitação

Os cenários usam a estrutura **Dado / Quando / Então**. Cada critério indica se há evidência de teste registrada ou se a validação precisa ser executada. Os testes SQL transacionais usam identidades fictícias e ROLLBACK; eles não substituem testes de interface e de navegador.

## 6.1 Autenticação e administração

- **CA-001 — Login válido:** Dada uma conta ativa e credenciais corretas, quando o funcionário realizar login, então deverá acessar a aplicação. **Evidência:** login válido no Preview foi confirmado no registro da Etapa 2. Regressões completas ainda pendentes.
- **CA-002 — Conta inativa:** Dado um perfil desativado, quando tentar acessar uma rota protegida, então o servidor deverá negar o acesso. **Evidência:** regra implementada; executar regressão manual no navegador.
- **CA-003 — Rota protegida:** Dado usuário sem sessão ou sem perfil ativo, quando acessar diretamente uma rota /app, então a aplicação deverá redirecionar/recusar o acesso. **Evidência:** proteção implementada na branch; teste negativo independente pendente.
- **CA-004 — Administração autorizada:** Dado um funcionário sem papel it_admin, quando tentar abrir painel ou executar operação administrativa, então deverá receber acesso negado. **Evidência:** proteções no servidor e regressão estrutural; repetir no navegador com duas contas.

## 6.2 Conversas, mensagens e grupos

- **CA-005 — Conversa direta idempotente:** Dado dois funcionários ativos, quando o primeiro iniciar conversa com o segundo mais de uma vez, então o sistema deverá devolver a mesma conversa direta. **Evidência:** teste SQL da Etapa 4 passou.
- **CA-006 — Isolamento de não participante:** Dada uma conversa com participantes definidos, quando terceiro usuário tentar consultar mensagens ou anexos, então não deverá receber o conteúdo. **Evidência:** testes SQL de Etapas 4 e 5 documentados como aprovados; tentativa em navegador/API ainda necessária.
- **CA-007 — Criar e administrar grupo:** Dado um criador ativo, quando criar grupo nomeado e gerenciar membros, então somente o titular autorizado poderá adicionar/remover membros e a saída do criador deverá transferir a titularidade. **Evidência:** teste SQL transacional da Etapa 4/5 passou.
- **CA-008 — Limite de participantes:** Dado grupo com 50 participantes ativos, quando tentar adicionar o 51º, então a operação deverá ser recusada. **Evidência:** regressão SQL da Etapa 5 passou.
- **CA-009 — Envio textual:** Dado participante ativo em conversa não arquivada, quando enviar texto dentro do limite de 10.000 caracteres, então a mensagem deverá persistir e ser disponibilizada aos participantes. **Evidência:** testes SQL de mensagens/recibos passaram; WebSocket real pendente.
- **CA-010 — Recibos:** Dada mensagem enviada a destinatário, quando o evento de entrega e depois a leitura ocorrerem, então o sistema deverá registrar recibos individuais. **Evidência:** teste SQL da Etapa 4 passou.
- **CA-011 — Histórico:** Dado histórico com mais de 50 mensagens, quando o usuário solicitar mensagens anteriores, então a aplicação deverá carregar o próximo bloco sem duplicar itens e preservar a rolagem. **Evidência:** implementação presente; validação visual pendente.
- **CA-012 — Busca:** Dado termo de pesquisa, quando o usuário pesquisar, então os resultados de funcionário, grupo e mensagem deverão respeitar o escopo autorizado. **Evidência:** implementação presente; validar resultados, erros, estados vazios, paginação/debounce.
- **CA-013 — Notificação:** Dada nova mensagem e permissão concedida pelo usuário, quando o navegador receber a notificação, então o aviso deverá ser genérico e não conter o texto da mensagem. **Evidência:** implementação documentada; teste manual nos navegadores suportados pendente.

## 6.3 Documentos

- **CA-014 — Tipos permitidos:** Dado arquivo PDF (`.pdf`, `application/pdf`) ou JPEG (`.jpg`/`.jpeg`, `image/jpeg`) com assinatura compatível, quando o funcionário fizer upload, então Storage e RPC deverão aceitar o arquivo; formatos diferentes, MIME/extensão divergentes e assinaturas incompatíveis deverão ser recusados. **Evidência:** consulta confirmou allowlist exata de dois MIME types, trigger e RPC; testes SQL estruturais passaram. Testes manuais positivos e negativos com arquivos reais ainda pendentes.
- **CA-015 — Limite de tamanho:** Dado PDF ou JPEG de até 10 MiB (10.485.760 bytes), quando enviado, então deverá respeitar o limite configurado; acima disso, deverá ser recusado. **Evidência:** limite confirmado no bucket e RPC; executar teste com arquivos reais válidos e acima do limite.
- **CA-016 — Download privado:** Dado anexo associado a conversa, quando participante ativo solicitar download, então o acesso deverá ser permitido; quando não participante solicitar, deverá ser negado. **Evidência:** policies Storage/RLS implementadas; teste real com duas contas e terceiro usuário pendente.
- **CA-017 — Scanner:** Dado anexo enviado, quando o serviço ClamAV não estiver implantado/conectado ou estiver indisponível, então o endpoint não poderá declarar o arquivo como limpo; quando estiver disponível, deverá retornar resultado real de arquivo limpo/infectado e atualizar o status. **Evidência:** código do serviço ClamAV, Dockerfile/blueprint Render e route handler existem; health check, variáveis de ambiente, teste com arquivos de amostra e fluxo ponta a ponta ainda precisam ser comprovados.

## 6.4 Auditoria, governança e entrega

- **CA-018 — Auditoria append-only:** Dado registro de auditoria, quando tentar editar ou excluir pelo fluxo protegido, então a operação deverá ser bloqueada. **Evidência:** regressão SQL da Etapa 5 documentada como aprovada.
- **CA-019 — Filtros de auditoria:** Dado painel de TI, quando aplicar período, usuário e ação, então a consulta deverá respeitar os filtros e a paginação. **Evidência:** implementação presente; reteste visual pendente.
- **CA-020 — Solicitação formal:** Dado funcionário ativo, quando registrar solicitação com tipo e justificativa válidos, então ela deverá ser armazenada com estado e referência quando aplicável. **Evidência:** tabela e tela presentes; fluxo completo precisa de teste manual.
- **CA-021 — Build/CI:** Dado commit candidato, quando o workflow executar instalação, auditoria de dependências, TypeScript, ESLint e build, então todos os passos deverão terminar com sucesso. **Evidência:** execução 45950483534 passou no commit 99764b3; confirmar novamente no head candidato atual.
- **CA-022 — Produção:** Dadas as PRs, testes e riscos ainda pendentes, quando não houver aceite formal, então nenhum deploy deverá ser promovido para Production. **Evidência:** status documentado indica Preview, PRs em rascunho e sem autorização de produção.

## 6.5 Critério de encerramento de um requisito

Um requisito somente pode ser marcado como validado quando houver:
1. cenário de teste reproduzível;
2. ambiente e versão/commit identificados;
3. resultado esperado e obtido;
4. evidência anexada à Issue ou PR;
5. pendências e limitações registradas;
6. aprovação do responsável pela validação.

Não utilizar somente um build READY como prova de funcionalidade, segurança, acessibilidade ou teste de navegador.


## 6.6 Identidade visual e temas

- **CA-023 — Marca Kalunga:** Dado qualquer tela pública ou autenticada, quando o usuário visualizar o cabeçalho/área institucional, então a marca deve aparecer como **Kalunga**, com wordmark inclinado monocromático, sem a grafia antiga no texto visível da interface. **Evidência:** páginas de login, conversas, grupos, solicitações e administração atualizadas na branch; inspeção visual completa pendente.
- **CA-024 — Alternância global:** Dado usuário em qualquer área da aplicação, quando acionar o controle de tema, então toda a interface deve alternar entre modo escuro e claro sem perder o estado da tela. **Evidência:** componente global e estilos por tokens implementados; teste de navegador pendente.
- **CA-025 — Persistência da preferência:** Dado tema escolhido pelo usuário, quando recarregar a página ou navegar para outra área, então o tema escolhido deve continuar aplicado; se `localStorage` estiver indisponível, a alternância durante a sessão deve continuar funcionando. **Evidência:** persistência e fallback implementados no componente; teste em navegador real pendente.
- **CA-026 — Acessibilidade dos temas:** Dado usuário que navega por teclado ou leitor de tela, quando alcançar o controle de tema, então deve receber nome acessível indicando o próximo modo e foco visível; textos, campos e mensagens devem manter contraste legível nos dois temas. **Evidência:** rótulo acessível e foco implementados; auditoria de contraste e leitor de tela pendente.
