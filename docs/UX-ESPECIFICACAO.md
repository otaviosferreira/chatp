# Especificação UX — jornadas, navegação e componentes do ChatP

**Data:** 01/12/2026  
**Produto:** ChatP — comunicação interna de funcionários Kalunga  
**Escopo:** funcionário e TI; clientes e fornecedores não acessam a aplicação.

## 1. Princípios de experiência

- Comunicação interna simples, familiar e orientada a conversas.
- Privacidade explícita: ações e conteúdos aparecem somente para participantes autorizados.
- Consistência entre login, inbox, conversa individual, grupo, solicitações e painel de TI.
- Identidade visual Kalunga monocromática; tema escuro como padrão e opção de tema claro.
- Estados de carregamento, vazio, sucesso, erro e ausência de permissão devem ser distinguíveis.
- A interface deve aceitar somente PDF/JPEG até 10 MiB para anexos e explicar bloqueios do scanner.

## 2. Personas operacionais

| Persona | Objetivo | Necessidade principal | Limite |
|---|---|---|---|
| Funcionário | Conversar com colegas e grupos | Encontrar pessoas, enviar/receber mensagens e documentos permitidos | Só acessa conversas das quais participa |
| TI | Administrar contas e configurações | Gerir funcionários, permissões, auditoria e registros | Papel TI não concede leitura transversal de conversas |
| SQA | Validar fluxos e riscos | Reproduzir cenários e registrar evidências | Usa apenas dados fictícios e Preview |

Personas são papéis de projeto, não resultado de pesquisa com usuários. Entrevistas e validação com funcionários ainda são necessárias.

## 3. Jornadas principais

### Entrar e recuperar acesso
1. Abrir login.
2. Informar e-mail corporativo e senha.
3. Receber feedback de validação/carregamento.
4. Se primeiro acesso exigir troca, definir senha pessoal.
5. Se esquecer senha, solicitar link e concluir redefinição.
6. Se link expirado/inválido, receber orientação segura para solicitar outro.

**Estados necessários:** campo vazio, formato inválido, credencial incorreta, conta desativada, envio pendente, e-mail não configurado, token expirado e senha atualizada.

### Iniciar conversa individual
1. Acionar nova conversa.
2. Pesquisar funcionário ativo.
3. Selecionar pessoa.
4. Abrir ou criar conversa individual.
5. Enviar mensagem e receber atualização em tempo real.

### Criar e administrar grupo
1. Acionar novo grupo.
2. Informar nome e selecionar funcionários ativos.
3. Confirmar criação.
4. Enviar mensagens e gerir participantes conforme papel de criador.
5. Sair do grupo e validar transferência de titularidade ou arquivamento.

### Enviar documento
1. Acionar anexo.
2. Selecionar PDF ou JPEG de até 10 MiB.
3. Exibir estado de validação e verificação.
4. Permitir download somente após scan limpo.
5. Explicar bloqueio para formato inválido, tamanho excedido, scanner indisponível ou arquivo infectado.

### Administrar funcionário
1. TI abre painel.
2. Consulta funcionários.
3. Cria, edita, altera papel ou desativa conta.
4. Confirma ações sensíveis.
5. Consulta registro de auditoria correspondente.

## 4. Arquitetura de informação

- **Autenticação:** Login, primeiro acesso, recuperação e confirmação.
- **Caixa de conversas:** lista, filtros, pesquisa, favoritos e não lidas.
- **Conversa:** cabeçalho, mensagens, composição, anexos e detalhes/participantes.
- **Solicitações:** fluxos administrativos disponíveis ao usuário.
- **Painel de TI:** Funcionários, Auditoria, Registros e Configurações.
- **Acessibilidade/tema:** alternância de tema e navegação por teclado consistente.

## 5. Wireframes textuais de baixa fidelidade

### Caixa de conversas
```text
+--------------------------------------------------------------+
| KALUNGA                         [Pesquisar] [Tema] [Perfil]   |
+----------------------+---------------------------------------+
| Conversas            | Conversa selecionada                   |
| [Todas][Não lidas]   | Nome / grupo          [Detalhes]       |
| [Favoritas]          |---------------------------------------|
| + Nova conversa      | Mensagens recebidas/enviadas           |
| + Novo grupo         |                                       |
|                      |---------------------------------------|
| Lista de conversas   | [Anexar PDF/JPEG] [Mensagem...] [Enviar]|
+----------------------+---------------------------------------+
```

### Painel de TI
```text
+--------------------------------------------------------------+
| KALUNGA / Painel de TI                         [Tema] [Perfil]|
+----------------------+---------------------------------------+
| Funcionários         | Título da seção                       |
| Auditoria            | [Filtros: período | usuário | evento]  |
| Registros            |---------------------------------------|
| Configurações        | Tabela / formulário                    |
|                      | Paginação e confirmação de ações       |
+----------------------+---------------------------------------+
```

Wireframes textuais são referência funcional, não protótipo visual navegável.

## 6. Sistema visual e temas

- Marca: wordmark Kalunga conforme referência fornecida, tratamento monocromático.
- Tema escuro padrão; tema claro alternável globalmente e preferência persistida.
- Usar tokens semânticos para fundo, superfície, texto, borda, foco, sucesso, alerta e erro.
- Não comunicar estado apenas por cor; incluir texto/ícone e rótulo acessível.
- Manter hierarquia tipográfica e espaçamento consistentes entre telas.
- Evitar modais sem ação clara de fechar/cancelar; botão X deve ter nome acessível e área clicável adequada.

## 7. Componentes e estados

| Componente | Estados/variantes | Comportamento esperado |
|---|---|---|
| Botão | padrão, hover, foco, pressionado, desabilitado, carregando | Nome claro; ação única; foco visível |
| Campo | vazio, preenchido, inválido, desabilitado | Rótulo persistente; erro associado ao campo |
| Modal | aberto, fechando, erro, confirmação | Escape fecha quando seguro; foco contido e devolvido |
| Toast/alerta | sucesso, aviso, erro, informação | Mensagem objetiva; não depender só de cor |
| Lista/tabela | carregando, vazia, erro, dados, paginação | Cabeçalhos e ações acessíveis |
| Anexo | selecionando, inválido, pending, clean, infected, error | Download só quando permitido pelo servidor |
| Tema | escuro, claro | Estado anunciado; preferência persistida quando possível |

## 8. Acessibilidade e responsividade — critérios para teste

- Fluxos críticos navegáveis somente com teclado.
- Foco visível e ordem lógica; foco não deve ficar preso após fechar modal.
- Campos com rótulos e mensagens de erro associados programaticamente.
- Contraste verificado nos dois temas; não usar cor como único indicador.
- Zoom de 200% sem perda de conteúdo/ações.
- Leitor de tela deve anunciar botões, status de envio, mensagens de erro e mudança de tema.
- Layout adaptado a desktop, tablet e celular; controles não devem se sobrepor.
- Alvos de toque confortáveis e botões de fechar claramente identificáveis.

## 9. Validação pendente

Não foram realizadas entrevistas formais, teste moderado com funcionários, auditoria automatizada de acessibilidade ou reteste independente nesta atualização. Executar o roteiro em desktop e celular, registrar navegador/viewport, tarefas, problemas, severidade, evidências e reteste. A implementação visual existente não prova usabilidade ou acessibilidade.
