# 5. Casos de uso e fluxos

Este documento descreve os principais fluxos funcionais do ChatApp Calunga. Os fluxos são uma descrição textual e não substituem diagramas UML que a equipe decidir incluir na apresentação.

## Atores

- **Funcionário ativo:** usuário interno com perfil active.
- **Administrador de TI:** usuário com papel it_admin e perfil ativo.
- **Serviços externos:** Supabase Auth, PostgreSQL/RLS, Realtime, Storage, Vercel e, quando configurado, serviço de e-mail e scanner antimalware.

## UC-001 — Autenticar-se

**Ator:** funcionário ou administrador ativo.  
**Pré-condições:** conta provisionada e perfil ativo.  
**Fluxo principal:**
1. O usuário abre a tela de login.
2. Informa e-mail e senha.
3. Supabase Auth valida as credenciais.
4. A aplicação consulta o usuário e o perfil.
5. O servidor autoriza a área protegida e apresenta a página inicial.

**Exceções:** credenciais inválidas; usuário sem perfil; perfil desativado; sessão inválida ou expirada.  
**Pós-condição:** sessão autenticada ou acesso negado.

## UC-002 — Administrar funcionário

**Ator:** Administrador de TI.  
**Pré-condições:** sessão ativa e papel it_admin.  
**Fluxo principal:**
1. Administrador abre a área de funcionários.
2. Consulta a lista e seleciona cadastrar ou editar.
3. Informa/atualiza os dados permitidos.
4. Backend valida papel, domínio, unicidade e regras de proteção.
5. Sistema persiste a operação e registra evento de auditoria.

**Exceções:** usuário sem autorização; dados inválidos; domínio não aceito; tentativa de remover o último administrador.  
**Pós-condição:** perfil atualizado e ação rastreável.

## UC-003 — Iniciar conversa direta

**Ator:** funcionário ativo.  
**Pré-condições:** remetente e destinatário ativos.  
**Fluxo principal:**
1. Funcionário abre o diretório.
2. Localiza outro funcionário.
3. Seleciona iniciar conversa.
4. Sistema cria ou recupera a conversa direta existente.
5. A conversa aparece na lista e pode receber mensagens.

**Exceções:** destinatário inativo; acesso negado; falha de criação.  
**Pós-condição:** conversa direta disponível aos participantes.

## UC-004 — Criar grupo

**Ator:** funcionário ativo.  
**Pré-condições:** criador ativo; participantes elegíveis.  
**Fluxo principal:**
1. Funcionário escolhe criar grupo.
2. Informa o nome do grupo.
3. Seleciona participantes.
4. Sistema valida titularidade, participantes e limite de 50 pessoas.
5. Sistema cria o grupo e registra os membros.

**Exceções:** nome ausente; participante inválido; grupo acima de 50 participantes; usuário sem autorização.  
**Pós-condição:** grupo criado com titular e participantes definidos.

## UC-005 — Enviar e receber mensagem

**Ator:** participante ativo.  
**Pré-condições:** participação ativa em conversa não arquivada.  
**Fluxo principal:**
1. Remetente digita a mensagem.
2. Sistema valida o limite de 10.000 caracteres e a autorização.
3. Mensagem é gravada no PostgreSQL.
4. Realtime notifica os participantes autorizados.
5. Recibos de destinatário são atualizados conforme entrega e leitura.

**Exceções:** usuário inativo; não participante; conversa arquivada; mensagem inválida; falha de rede.  
**Pós-condição:** mensagem persistida e recibos disponíveis conforme os eventos ocorridos.

## UC-006 — Consultar histórico e pesquisar

**Ator:** participante ativo.  
**Fluxo principal:**
1. Usuário abre uma conversa ou a área de busca.
2. Sistema apresenta as mensagens disponíveis no escopo autorizado.
3. Ao solicitar histórico anterior, carrega até 50 mensagens anteriores usando cursor estável.
4. Busca pode retornar funcionários, grupos e mensagens que o usuário tenha permissão para consultar.

**Exceções:** termo inválido; ausência de resultados; falha de consulta.  
**Pós-condição:** histórico ou resultados são apresentados sem ultrapassar o escopo de autorização.

## UC-007 — Enviar e baixar documento

**Ator:** participante ativo.  
**Pré-condições:** conversa disponível; arquivo PDF (`.pdf`) ou JPEG (`.jpg`/`.jpeg`), MIME e assinatura compatíveis, dentro do limite de 10 MiB.  
**Fluxo principal:**
1. Usuário seleciona um arquivo PDF ou JPEG.
2. Interface valida extensão, MIME, limite e assinatura básica.
3. Storage aplica allowlist PDF/JPEG, limite de 10 MiB e políticas de participação.
4. RPC registra mensagem e metadados do documento.
5. Participantes autorizados podem realizar download autenticado.

**Exceções:** formato diferente de PDF/JPEG; extensão/MIME/assinatura incompatível; tamanho excedido; usuário não participante; falha de Storage; scanner indisponível.  
**Pós-condição:** documento armazenado e restrito à conversa; não é considerado seguro sem varredura antimalware real.

## UC-008 — Receber notificação

**Ator:** funcionário destinatário.  
**Pré-condições:** evento de nova mensagem e permissão do navegador quando aplicável.  
**Fluxo principal:** sistema exibe aviso genérico; o texto privado da mensagem não é incluído na notificação do sistema.  
**Pós-condição:** destinatário é alertado sem exposição do conteúdo.

## UC-009 — Consultar auditoria e registros

**Ator:** Administrador de TI.  
**Pré-condições:** sessão ativa e papel it_admin.  
**Fluxo principal:**
1. Administrador abre Auditoria.
2. Filtra por período, usuário e ação.
3. Sistema consulta registros e pagina os resultados.
4. Eventos são apresentados com data/hora, ator, ação, alvo e detalhes disponíveis.

**Exceções:** usuário sem papel; filtros inválidos; falha de consulta.  
**Pós-condição:** eventos consultados; a trilha original permanece append-only.

## UC-010 — Registrar solicitação formal

**Ator:** funcionário ativo; TI acompanha.  
**Pré-condições:** usuário autenticado e justificativa preenchida.  
**Fluxo principal:**
1. Funcionário abre solicitações.
2. Escolhe o tipo e informa justificativa/referência quando aplicável.
3. Sistema registra a solicitação no banco.
4. TI consulta e atualiza o estado conforme as permissões.

**Exceções:** justificativa ausente/fora do limite; tipo inválido; usuário sem acesso.  
**Pós-condição:** solicitação rastreável com estado registrado.

## Observação sobre diagramas

A branch contém modelo relacional, páginas e fluxos implementados, mas esta pasta não assume que um diagrama UML já foi produzido. A equipe deve incluir o diagrama efetivamente construído no projeto e explicar seu objetivo no slide. Um desenho do banco de dados não deve ser chamado automaticamente de diagrama de classes UML sem que sua notação e conteúdo sejam apropriados.
