# Etapa 6 — roteiro de testes manuais para aceite

**Ambiente:** somente Vercel Preview + Supabase chatapp-dev. Usar contas e arquivos fictícios, nunca dados corporativos reais.
**Pré-condição dos anexos:** criar o serviço ClamAV no Render, configurar ANTIVIRUS_SCAN_URL e ANTIVIRUS_SCAN_TOKEN no Preview e confirmar /health como ok. Sem isso, anexos devem permanecer bloqueados para download.

## 1. Preparação
- [ ] Abrir o Preview atualizado do PR #74.
- [ ] Usar dois perfis de navegador separados para simular duas contas.
- [ ] Ter funcionário ativo fictício e conta TI fictícia.
- [ ] Confirmar que nenhum dado real foi copiado.
- [ ] Confirmar daemon ClamAV ativo e assinaturas recentes.
- [ ] Executar scanner/test-eicar.sh dentro do container; esperado PASS.

## 2. Login, sessão e recuperação
- [ ] Login com credenciais válidas.
- [ ] Login com senha incorreta deve falhar sem revelar informação desnecessária.
- [ ] Logout encerra sessão e impede retorno a /app pelo botão Voltar.
- [ ] /app sem sessão redireciona ao login.
- [ ] Desativar perfil de teste e confirmar bloqueio ao chat e Server Actions.
- [ ] Solicitar recuperação com e-mail de teste e concluir usando link novo em outro navegador.
- [ ] Testar link expirado, reutilizado e senha inválida.
- [ ] Primeiro acesso com senha temporária abre tela para definir senha.
- [ ] Validar convite/reenvio após configuração M365.

## 3. Conversas, grupos, Realtime e recibos
- [ ] Conta A inicia conversa direta com B.
- [ ] A envia mensagem; B recebe em tempo real sem atualizar página.
- [ ] Recarregar ambas as páginas e confirmar persistência.
- [ ] Validar enviada, entregue e lida nas duas contas.
- [ ] A cria grupo com B e C; mensagem chega aos participantes.
- [ ] Criador adiciona/remove membro; removido deixa de ler mensagens e arquivos.
- [ ] Criador sai do grupo e validar transferência de titularidade ou arquivamento.
- [ ] Não participante não abre detalhe, mensagens ou anexos.
- [ ] Testar voltar às conversas, X, modais e navegação desktop/celular.

## 4. Pesquisa e caixa de entrada
- [ ] Pesquisar nome, departamento, grupo e conteúdo de mensagem.
- [ ] Testar termo com acento e frase de várias palavras.
- [ ] Confirmar debounce, destaque e paginação por categoria.
- [ ] Validar Tudo, Não lidas e Favoritas.
- [ ] Ler/enviar mensagem na outra sessão e confirmar atualização total de não lidas.
- [ ] Carregar histórico antigo sem duplicatas e com rolagem preservada.

## 5. Documentos e ClamAV
- [ ] Enviar PDF fictício e imagens JPEG com extensões .jpg e .jpeg; após scan clean, baixar.
- [ ] Tentar DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV, PNG, GIF e outros formatos; todos devem ser recusados.
- [ ] Arquivo acima de 10 MB deve ser recusado.
- [ ] Renomear conteúdo inválido para .pdf/.jpg/.jpeg; a assinatura incompatível deve ser recusada pelo fluxo.
- [ ] Enviar um PDF ou JPEG de teste contendo a assinatura EICAR; ClamAV deve marcar infected e bloquear download.
- [ ] Simular scanner indisponível ou assinatura antiga; anexo fica error/pending e download segue bloqueado.
- [ ] Conta C sem participação não baixa objeto nem lista bucket.
- [ ] Conta desativada não inicia scan nem baixa arquivo.
- [ ] Arquivo criptografado e arquivo que exceda limites de varredura devem ser bloqueados.
- [ ] Alteração scan_status chega à conversa por Realtime.

## 6. Administração e auditoria
- [ ] TI acessa Funcionários, Auditoria, Registros e Configurações.
- [ ] Funcionário recebe bloqueio no painel e APIs administrativas.
- [ ] Criar funcionário de teste e validar perfil, papel e estado.
- [ ] Alterar dados/papel/estado e confirmar auditoria.
- [ ] Filtrar auditoria por período, usuário e evento.
- [ ] Paginação preserva contagem e ordem.
- [ ] Tentativa de alterar/excluir evento fora do fluxo permitido falha.
- [ ] TI não lê conversa/anexo da qual não participa.
- [ ] Último administrador ativo não pode ser desativado/rebaixado.

## 7. Acessibilidade, responsividade e smoke tests
- [ ] Navegar somente com teclado; verificar foco visível e ordem lógica.
- [ ] Validar rótulos, erros, leitor de tela e contraste.
- [ ] Testar desktop, tablet e celular.
- [ ] Recarregar login, conversa, grupo, solicitações e painel.
- [ ] Verificar console do navegador e logs Vercel; registrar evidências.
- [ ] Registrar PASS/FAIL, conta fictícia, navegador, commit e evidência.

## 8. Backup e recuperação

- [ ] Executar scripts/backup-supabase.sh com credencial de DB em terminal seguro.
- [ ] Executar npm run backup:storage com chave Supabase secreta em terminal seguro.
- [ ] Verificar os dois checksums SHA-256 e confirmar que ambos os artefatos estão criptografados.
- [ ] Descriptografar cópias com a chave privada age, sem expor conteúdo em logs.
- [ ] Restaurar banco e objetos em projeto Supabase isolado; nunca sobrescrever chatapp-dev ou Production.
- [ ] Validar contagem de anexos, object paths, acesso privado, scan_status e downloads após restauração.

## 9. Critérios de aceite
- [ ] Fluxos críticos passam nas duas sessões.
- [ ] Não participante/anon não acessa mensagens, anexos ou auditoria protegida.
- [ ] Downloads só ocorrem com scan_status clean.
- [ ] Nenhum erro crítico de console, Server Action ou Supabase permanece.
- [ ] SQA independente revisa evidências e riscos.
- [ ] TI/Jurídico aprovam políticas, transferência internacional, retenção e backup.
- [ ] Responsável autoriza explicitamente merge e Production.

Build e verificações SQL estruturais não substituem os testes de navegador nem a aprovação independente.

## 10. Identidade visual e alternância de tema
- [ ] Confirmar que o wordmark aparece como **Kalunga** no login, caixa de entrada, conversa individual, grupo, solicitações e todas as abas do painel de TI.
- [ ] No modo escuro (padrão), verificar leitura de mensagens, cards, tabelas, formulários, modais e avisos.
- [ ] Acionar o controle global e confirmar que o modo claro altera todas as superfícies, textos, campos, bordas e mensagens sem deixar áreas escuras inesperadas.
- [ ] Navegar entre login, caixa de entrada, conversa, grupo, solicitações e painel administrativo; confirmar que o tema permanece escolhido.
- [ ] Recarregar a página e abrir nova aba no mesmo navegador; confirmar a persistência da preferência.
- [ ] Navegar pelo teclado até o controle de tema; verificar nome acessível, estado pressionado e foco visível.
- [ ] Conferir contraste dos dois temas, zoom de 200%, viewport móvel e se o botão flutuante não encobre controles críticos.
- [ ] Repetir com armazenamento local bloqueado; a alternância na sessão ainda deve funcionar.
- [ ] Registrar navegador, viewport, tema, commit, PASS/FAIL e evidência visual. Não marcar aceite com base apenas na existência do componente.
