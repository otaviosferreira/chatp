# 7. Arquitetura, modelo de dados e segurança

## 7.1 Stack identificada

| Camada | Tecnologia observada | Uso |
|---|---|---|
| Aplicação web | Next.js 16.4.5 | App Router, páginas, rotas e renderização no servidor |
| Interface | React 19.2.0 | Componentes e estados de interface |
| Linguagem | TypeScript 5.9.3 | Tipagem e validação estática |
| Runtime | Node.js 22.x | Ambiente de execução da aplicação |
| Sessão/Auth | Supabase Auth + @supabase/ssr 0.12.7 | Login e sessão SSR por cookies |
| Backend/Dados | Supabase PostgreSQL 17.12 | Persistência do produto |
| Autorização | PostgreSQL RLS e funções controladas | Isolamento e validação de operações |
| Tempo real | Supabase Realtime | Mensagens, recibos, conversas e anexos |
| Arquivos | Supabase Storage | Bucket privado de documentos |
| Hospedagem | Vercel | Ambientes Preview; produção não liberada |

As versões acima foram observadas no package.json da branch de desenvolvimento. O framework web utilizado é Next.js; Supabase é a plataforma de backend e dados, não o framework frontend.

## 7.2 Componentes principais

- **App Router:** organiza rotas de login, aplicação, conversas, administração e solicitações.
- **Server Components e SSR:** consultam sessão e perfil no servidor antes de liberar páginas protegidas.
- **Server Actions:** executam operações de aplicação e administração com validação no servidor.
- **Route Handlers:** disponibilizam endpoints específicos, incluindo o endpoint de verificação de anexos.
- **Proxy de sessão:** renova/verifica sessão e protege navegação.
- **Supabase SSR:** cria clientes associados à sessão por cookies.
- **Cliente administrativo:** módulo server-only para operações que exigem chave privilegiada; a chave não deve ser exposta ao navegador.
- **Realtime:** transmite mudanças a clientes autorizados.
- **Storage privado:** guarda documentos e aplica políticas de acesso por usuário/conversa.

## 7.3 Modelo de dados

Entidades centrais identificadas nas migrations e na documentação do projeto:

| Entidade | Finalidade |
|---|---|
| profiles | Perfil ligado ao usuário do Supabase Auth, com nome, e-mail, papel e status |
| conversations | Conversa direta ou em grupo, título e estado de arquivamento |
| conversation_members | Associação de usuários a conversas, com datas de entrada/saída |
| messages | Mensagens textuais com remetente, conversa, conteúdo e data |
| message_receipts | Recibos individuais de entrega/leitura por destinatário |
| attachments | Metadados do documento associado à mensagem/conversa |
| audit_logs | Trilha de eventos administrativos e de governança |
| access_requests | Solicitações formais, justificativa, referência e estado |

O modelo evolui por migrations versionadas em supabase/migrations. Consulte o histórico real antes de reexecutar migrations manualmente.

## 7.4 Segurança e autorização

- RLS está habilitada nas tabelas públicas do produto, conforme verificações registradas.
- Usuários anônimos não devem possuir acesso direto a tabelas privadas nem executar funções sensíveis.
- Mensagens e anexos dependem de participação ativa na conversa.
- A leitura por perfil it_admin não deve ser tratada como bypass global das mensagens: o hardening da Etapa 5 documenta o bloqueio de leitura de conversas de que o administrador não participa.
- Operações sensíveis de criação/alteração de conversas são executadas por RPCs com validação de identidade/participação e grants restritos.
- Auditoria é protegida por políticas e triggers append-only.
- Exclusão física de perfis, mensagens e logs possui bloqueios específicos.
- Chaves secretas administrativas e tokens de serviços externos devem ficar em variáveis secretas server-side.

## 7.5 Documentos e Storage

A migration `20261201131522_chatp_document_attachments.sql` criou o bucket privado `chat-attachments`. A migration `20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql` atualiza sua configuração para limite de 10.485.760 bytes e allowlist exata de dois MIME types:

- `application/pdf` — extensão `.pdf`;
- `image/jpeg` — extensões `.jpg` e `.jpeg`.

DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV e demais formatos são recusados. A RPC `create_message_with_attachment` e um trigger de banco validam o par extensão/MIME, participação, estado da conversa, limite e caminho do objeto, registrando mensagem/metadados de forma atômica. A política de leitura permite download somente para participantes ativos, com scan `clean` e formato PDF/JPEG aprovado. Anexos legados de outros formatos não são removidos automaticamente, mas o download fica bloqueado.

**Limitação crítica:** o repositório contém um serviço ClamAV em `scanner/server.js`, um Dockerfile e um blueprint Render (`render.yaml`). O serviço exige `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e `SCANNER_API_TOKEN`; a aplicação Next.js exige `ANTIVIRUS_SCAN_URL` e `ANTIVIRUS_SCAN_TOKEN` para chamá-lo. O código do scanner aceita somente pares de extensão/MIME PDF e JPEG e confere a assinatura básica. O serviço ainda não está implantado/saudável nem conectado por essas variáveis no Preview. A validação de tipo/assinatura não substitui antivírus: não declarar documentos como limpos nem usar arquivos corporativos sensíveis até testar health check, envio, resultados clean/infected e atualização de `scan_status`.

## 7.6 Validações registradas

- Testes transacionais de criação de conversa direta, grupo, recibos e isolamento foram documentados como aprovados.
- Regressão de segurança SQL foi documentada como aprovada, incluindo limite de grupo, último administrador, auditoria append-only e isolamento.
- Verificação estrutural do Storage privado, allowlist exata PDF/JPEG, trigger, RPC, policies, grants e Realtime de anexos foi executada e passou no Supabase de desenvolvimento.
- GitHub Actions passou em instalação, npm audit, TypeScript, ESLint e build no commit 99764b3.
- O build/Preview em um commit posterior não substitui a execução integral da CI no head exato que será apresentado.
- Testes com duas sessões independentes de navegador, scanner, acessibilidade, carga e revisão de segurança independente permanecem pendentes.

## 7.7 Diagramas para a apresentação

Não foi localizado um arquivo de diagrama UML dentro da branch analisada. Antes de apresentar:
1. criar ou localizar o diagrama realmente utilizado pela equipe;
2. verificar se a notação corresponde ao tipo declarado;
3. explicar quais entidades/atores/componentes aparecem;
4. explicar que decisão ou fluxo o diagrama ajudou a esclarecer;
5. inserir imagem legível no slide.

Um diagrama de classes pode representar Perfil, Conversa, Participante, Mensagem, Recibo, Anexo, Registro de Auditoria e Solicitação. Um diagrama de sequência pode explicar o fluxo de envio/entrega de mensagem. Use somente os diagramas efetivamente construídos e revisados pela equipe.
