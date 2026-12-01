# 11. Pendências e decisões

Este documento registra itens que podem afetar a implementação, a apresentação ou a liberação. Os estados refletem os registros consultados em 01/12/2026 e devem ser atualizados antes da entrega final.

## 11.1 Pendências técnicas e de validação

| ID | Tema | O que falta | Responsável sugerido | Situação |
|---|---|---|---|---|
| P-001 | Pull Requests | Revisar e integrar PRs na sequência acordada; PR #74 permanece Draft | Tech Lead e equipe | Pendente |
| P-002 | Branch principal | Integrar a implementação da branch feat/etapa-4-comunicacao à sequência principal | Tech Lead | Pendente |
| P-003 | Teste de Realtime | Validar troca de mensagens e recibos em duas sessões de navegador independentes | SQA/DEV | Pendente |
| P-004 | Histórico | Validar visualmente paginação de 50 mensagens, cursor e preservação de rolagem | SQA/DEV | Pendente |
| P-005 | Busca | Validar categorias, estados vazios/erro; implementar debounce e paginação dos resultados | DEV/SQA | Pendente |
| P-006 | Não lidas | Melhorar contagem/resumo por conversa para volumes maiores | DEV | Pendente |
| P-007 | Auditoria | Retestar filtros, paginação e fuso de Brasília no navegador | SQA | Pendente |
| P-008 | Scanner | Implantar/validar serviço ClamAV no Render, configurar SUPABASE_URL/SUPABASE_SECRET_KEY/SCANNER_API_TOKEN, conectar ANTIVIRUS_SCAN_URL/ANTIVIRUS_SCAN_TOKEN na Vercel e testar atualização de scan_status | Tech Lead/DEV/SQA | Bloqueador para uso seguro de documentos sensíveis |
| P-009 | Documentos | Testar upload/download real com duas contas e acesso negado a terceiro usuário | SQA | Pendente |
| P-010 | E-mail | Validar envio de convites e recuperação com serviço corporativo (SMTP/Microsoft 365) | Tech Lead/SQA | Pendente |
| P-011 | Acessibilidade | Validar teclado, foco, contraste e leitor de tela | UX/SQA | Pendente |
| P-012 | Responsividade | Validar desktop, tablet e celular com evidência | UX/SQA | Pendente |
| P-013 | Segurança independente | Revisar avisos do Advisor e executar revisão/teste independente | Tech Lead/SQA | Pendente |
| P-014 | CI | Executar workflow completo no commit exato candidato à integração/release | Tech Lead | Pendente |
| P-015 | Carga e continuidade | Definir metas, medir desempenho e testar backup/restauração | Tech Lead | Pendente |
| P-016 | Privacidade | Avaliar região us-east-2, transferência internacional, retenção e LGPD | Organização/Jurídico | Pendente |
| P-017 | UML | Produzir/localizar os diagramas realmente utilizados e incluí-los na apresentação | Tech Lead/DEV | Não localizado na branch analisada |
| P-018 | Equipe | Preencher número de equipe, nomes, RAs e distribuição real das funções na capa | PO | Pendente |
| P-019 | Slides | Inserir screenshots reais, links das Issues e evidências individuais | Todos | Pendente |

## 11.2 Decisão sobre os tipos de anexo — 01/12/2026

**Decisão registrada:** conforme orientação explícita do responsável pelo produto nesta execução, o ChatP aceita somente:
- PDF: extensão `.pdf`, MIME `application/pdf`;
- JPEG: extensões `.jpg` ou `.jpeg`, MIME `image/jpeg`.

O limite permanece em 10 MiB (10.485.760 bytes). DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV, PNG, GIF e demais formatos não são permitidos.

A migration `20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql` foi aplicada no Supabase de desenvolvimento. Ela atualiza a allowlist do bucket privado, reforça a RPC de criação, adiciona trigger de validação no banco e limita download também para metadados legados fora da allowlist. A interface e o scanner ClamAV foram alinhados. Testes estruturais do bucket/RPC/policy/trigger passaram; testes manuais de upload/download com duas contas permanecem pendentes.

Não há pendência de decisão de produto sobre o formato; permanecem pendentes os testes reais e a implantação operacional do scanner.

## 11.3 Scanner antimalware

O endpoint de scan existe no código, mas depende de ANTIVIRUS_SCAN_URL e ANTIVIRUS_SCAN_TOKEN. Sem a integração externa, a rota informa que o antivírus não está configurado e mantém o arquivo pendente.

A checagem de extensão, MIME e assinatura básica não detecta malware e pode ser contornada por um cliente adulterado. Até que o serviço esteja implantado, saudável, conectado e aprovado com testes de arquivos limpos/infectados:
- não afirmar que arquivos foram verificados;
- não liberar uso com documentos corporativos sensíveis;
- não declarar a funcionalidade pronta para produção.

## 11.4 Situação de branches e Pull Requests

Na consulta realizada em 01/12/2026:
- PR #74, “Etapa 4 — Conversas individuais, grupos e mensagens em tempo real”, estava aberta e em Draft.
- A branch de desenvolvimento era feat/etapa-4-comunicacao, com base feat/etapa-3-administracao.
- PRs #71, #72, #73 e #75 também estavam abertas em Draft, conforme o status técnico registrado.
- PR #75 foi registrada como não mergeable e precisa ser reconciliada com as mudanças de primeiro acesso das outras branches.
- A branch principal ainda não continha a aplicação completa da branch de comunicação na árvore consultada.

Esta pasta Docs foi criada na branch feat/etapa-4-comunicacao, para acompanhar o código em validação e a PR #74. Os documentos só aparecerão na branch main depois da integração da respectiva Pull Request ou de um commit equivalente na branch principal.

## 11.5 Alertas de segurança e operação

- Proteção contra senhas vazadas permanece desativada no plano Free do Supabase, conforme o status técnico.
- O Security Advisor registra avisos de RPCs SECURITY DEFINER executáveis por authenticated. As funções foram revisadas e usam search_path vazio, com execução revogada para anon, mas a exceção precisa de aprovação formal.
- Quatro índices foram apontados como não utilizados em ambiente de desenvolvimento; não remover sem carga representativa e análise dos planos.
- A região de dados foi registrada como us-east-2; solicitar avaliação jurídica/privacidade sobre transferência internacional.
- Senha temporária compartilhada/fraca usada em fluxo de demonstração não é aceitável para produção.
- Teste de intrusão independente e teste de carga representativo ainda não foram realizados.

## 11.6 Condições para encerrar a apresentação

Antes da apresentação:
1. confirmar com PO a allowlist atual de anexos;
2. localizar/criar os diagramas UML que serão exibidos;
3. preencher a capa com integrantes e RAs;
4. selecionar Issues reais para cada DEV, SQA e UX;
5. relacionar cada Issue a RF/RNF e CA;
6. obter evidências de resultado esperado e obtido;
7. atualizar os status de validação;
8. testar o arquivo de slides em outro computador.

## 11.7 Condições para liberação de produção

Não liberar produção até:
- PRs integradas e revisadas;
- CI verde no commit candidato;
- migrations verificadas no ambiente correto;
- scanner antimalware real configurado e testado;
- fluxo de e-mail validado;
- testes em dois navegadores, acessibilidade, responsividade e segurança concluídos;
- análise jurídica/privacidade e operação aprovadas;
- plano de backup, restauração e rollback definido;
- autorização explícita do responsável.

A existência deste documento ou a conclusão dos slides não significa que a aplicação recebeu aceite de produção.


## Identidade visual e temas — 01/12/2026

**Decisão aplicada na branch `feat/identidade-kalunga-tema`:** a marca visível passa a ser **Kalunga**, inspirada na referência enviada, com wordmark inclinado e paleta monocromática preto/branco. A aplicação inicia no modo escuro e disponibiliza modo claro por um controle global; a preferência é persistida no navegador.

**Implementação registrada:** layout global, componente `app/theme-toggle.tsx`, tokens CSS e páginas de login, comunicação, solicitações e administração. Issues #57 (UX) e #65 (Tech Lead) atualizadas e mantidas abertas.

**Pendências de aceite:** inspeção visual em todas as rotas e modais, persistência após recarga/nova aba, contraste, leitor de tela, teclado, zoom e responsividade em desktop/tablet/celular. A implementação na branch não significa deploy nem aceite final.
