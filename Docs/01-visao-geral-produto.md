# 1. Visão geral do produto

## 1.1 Identificação

- **Nome para apresentação:** ChatApp Kalunga.
- **Identificação no repositório:** ChatP.
- **Organização atendida:** Kalunga.
- **Tipo:** aplicação web de comunicação corporativa interna.
- **Público principal:** funcionários cadastrados pela equipe de TI.
- **Perfis do sistema:** employee e it_admin.
- **Stack identificada na branch de desenvolvimento:** Next.js 16.4.5, React 19.2.0, TypeScript 5.9.3 e Node.js 22.x.
- **Backend e dados:** Supabase Auth, PostgreSQL, Row Level Security (RLS), Realtime e Storage.
- **Hospedagem:** projeto Vercel chatp, com ambiente Preview usado na validação.
- **Estado de liberação:** desenvolvimento em Preview; sem autorização de produção registrada.

## 1.2 Problema

A Kalunga precisa de um canal próprio para comunicação corporativa entre funcionários, com controle institucional de contas, conversas, arquivos, solicitações formais e auditoria. O projeto busca reduzir a dependência de ferramentas externas para a comunicação interna e concentrar as informações em uma aplicação administrada pela organização.

O sistema não deve ser apresentado como garantia de que a empresa sempre será notificada antes de qualquer requisição externa de dados. A possibilidade de aviso depende da legislação, da natureza da requisição e da avaliação jurídica da organização.

## 1.3 Objetivo

Disponibilizar uma aplicação web na qual funcionários autenticados possam conversar individualmente ou em grupos internos, enviar mensagens, receber confirmações de entrega/leitura e consultar documentos permitidos. A equipe de TI dispõe de áreas administrativas e de auditoria protegidas por autenticação e autorização.

## 1.4 Atores e perfis

1. **Funcionário (employee):** entra com conta ativa, consulta o diretório, participa de conversas, envia mensagens e documentos autorizados e recebe notificações.
2. **Administrador de TI (it_admin):** utiliza as áreas administrativas para gerenciar funcionários e consultar registros administrativos conforme as permissões implementadas.
3. **Sistema:** executa autenticação, aplicação das políticas RLS, atualização em tempo real, recibos, registro de eventos e validações de arquivos.

O modelo atual utiliza os papéis employee e it_admin. Não se deve afirmar que existem vários níveis granulares de permissão de leitura de conteúdo sem demonstrar a implementação e a autorização correspondente.

## 1.5 Escopo funcional observado na branch de desenvolvimento

- Login por e-mail e senha com Supabase Auth e sessão SSR.
- Bloqueio de acesso a rotas protegidas para usuários sem perfil ativo.
- Painel de TI para funcionários, auditoria, registros, configurações e solicitações.
- Conversas diretas entre funcionários ativos.
- Criação e administração de grupos, com limite técnico de 50 participantes.
- Envio e persistência de mensagens de texto.
- Atualização de mensagens e recibos por Supabase Realtime.
- Recibos individuais de entrega e leitura.
- Histórico com carregamento progressivo de 50 mensagens.
- Pesquisa de funcionários, grupos e mensagens, respeitando a autorização de acesso.
- Notificações do navegador após consentimento explícito, sem expor o texto da mensagem.
- Upload e download de arquivos PDF (`.pdf`) e imagens JPEG (`.jpg`/`.jpeg`) em bucket privado, com limite de 10 MiB e acesso restrito a participantes ativos.
- Filtros e paginação da auditoria.
- Registro de solicitações formais e eventos de governança.

**Regra de anexos definida em 01/12/2026:** o escopo foi restringido por orientação explícita do responsável pelo produto a PDF e JPEG, com limite de 10 MiB. A migration `20261201172707_chatp_restrict_attachments_to_pdf_jpeg.sql` aplica a regra no Storage e banco; a interface e o scanner também a validam. O repositório contém o serviço ClamAV em `scanner/server.js` e blueprint Render em `render.yaml`, mas implantação, health check e conexão com a aplicação ainda precisam de evidência operacional.

## 1.6 Fora do escopo ou ainda não liberado

- Uso em produção sem aceite final e sem autorização explícita.
- Upload de documentos corporativos sensíveis enquanto o serviço ClamAV não estiver implantado, saudável, conectado à aplicação e validado ponta a ponta.
- Declaração de que convites e recuperação de senha por e-mail estão plenamente validados sem comprovação de entrega pelo serviço de e-mail.
- Declaração de que Realtime está aprovado em cenário real antes do teste com duas sessões de navegador independentes.
- Declaração de acessibilidade, responsividade ou desempenho aprovados antes da execução dos testes correspondentes.

## 1.7 Arquitetura em alto nível

1. O navegador acessa a aplicação Next.js por HTTPS.
2. O Next.js executa páginas, Server Actions e Route Handlers, aplicando autenticação e validação no servidor.
3. Supabase Auth gerencia identidade e sessão.
4. PostgreSQL armazena perfis, conversas, participantes, mensagens, recibos, anexos, solicitações e auditoria.
5. RLS e funções controladas limitam o acesso às linhas e operações permitidas.
6. Supabase Realtime distribui eventos autorizados.
7. Supabase Storage guarda documentos em bucket privado.
8. Vercel hospeda os ambientes da aplicação; o Preview é o ambiente de demonstração/validação atualmente documentado.

## 1.8 Estado do projeto

| Área | Situação registrada |
|---|---|
| Autenticação | Implementada na branch; regressões de sessão e e-mail ainda pendentes |
| Administração | Implementada na branch; parte dos testes manuais foi informada como concluída, com regressão independente pendente |
| Conversas e grupos | Implementados na branch; testes SQL passaram; WebSocket em dois navegadores pendente |
| Mensagens e recibos | Implementados na branch; validação visual e reconexão pendentes |
| Busca e histórico | Implementados na branch; debounce/paginação da busca e volume de não lidas têm limitações |
| Anexos | Bucket privado e fluxo implementados; código/blueprint ClamAV presentes, mas deploy, health check, integração e testes ponta a ponta pendentes |
| Segurança | Regressões SQL/estruturais registradas como aprovadas; revisão independente pendente |
| Release | PRs em rascunho; produção não autorizada |

## 1.9 Premissas e restrições

- O uso é destinado a funcionários cadastrados pela TI.
- Contas inativas não devem acessar áreas protegidas.
- Conversas podem ser diretas ou em grupo.
- O limite documentado para grupos é de 50 participantes.
- O limite configurado para arquivos é de 10 MB.
- Acesso a conversas e anexos deve obedecer às políticas de participação ativa.
- A região do projeto Supabase foi registrada como us-east-2. A organização deve avaliar a transferência internacional de dados pessoais e os requisitos aplicáveis da LGPD.
- O estado da branch de desenvolvimento não equivale a uma liberação em produção.

## 1.10 Critério geral de conclusão

O produto somente poderá ser considerado pronto quando as Pull Requests forem reconciliadas e aprovadas, a CI passar no commit candidato, os testes funcionais e de segurança forem concluídos, o scanner for integrado, as pendências de e-mail e acessibilidade forem tratadas, o risco de dados/região for avaliado e o responsável autorizar formalmente a liberação.


## 1.11 Identidade visual e temas

- **Marca exibida:** Kalunga, utilizando o arquivo original `public/kalunga-logo.webp` enviado pelo responsável pelo produto.
- **Paleta:** preto, branco e tons neutros; cabeçalhos mantêm a assinatura preta, enquanto superfícies e textos acompanham o tema selecionado.
- **Modo escuro:** tema inicial da aplicação.
- **Modo claro:** disponível pelo controle global de tema.
- **Persistência:** preferência salva no armazenamento local do navegador (`localStorage`), mantendo a escolha após recarregar a página. Se o navegador bloquear armazenamento, a alternância visual continua funcionando durante a sessão.
- **Abrangência:** login, caixa de entrada, conversas, grupos, painéis administrativos e solicitações.
- **Estado:** implementação registrada na branch `feat/identidade-kalunga-tema`; validação manual de contraste, navegação, responsividade e persistência ainda pendente.
