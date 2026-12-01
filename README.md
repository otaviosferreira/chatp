# ChatApp Kalunga

Sistema web de comunicação corporativa interna da Kalunga. O repositório é identificado como **ChatP**.

## Estado do projeto

A implementação principal em validação está na branch `feat/etapa-4-comunicacao`, associada à [PR #74](https://github.com/otaviosferreira/chatp/pull/74), que permanece aberta e em rascunho. A branch contém a aplicação Next.js, autenticação, administração, conversas, grupos, mensagens, recibos, pesquisa, auditoria e upload/download de documentos em Storage privado.

O ambiente documentado para demonstração é o Vercel Preview. **Não há autorização de produção registrada.** Testes em duas sessões de navegador, validações de acessibilidade, revisão independente de segurança e outros critérios de aceite ainda precisam ser concluídos.

## Regras essenciais

- Acesso destinado a funcionários cadastrados pela TI; não há auto cadastro na interface.
- Contas desativadas não devem acessar as áreas protegidas.
- Conversas diretas e grupos internos, com limite de 50 participantes por grupo.
- Mensagens de texto com recibos individuais de entrega e leitura.
- Arquivos armazenados em bucket privado, com limite de 10 MiB por arquivo.
- Formatos permitidos: PDF (`.pdf`, `application/pdf`) e JPEG (`.jpg`/`.jpeg`, `image/jpeg`), com validação de extensão, MIME e assinatura básica.
- Outros formatos (Word, Excel, PowerPoint, TXT, CSV, PNG, GIF etc.) são recusados. A regra também é aplicada no Supabase Storage, na RPC/trigger do banco, na política de download e no scanner. Anexos antigos em formatos não permitidos não são apagados automaticamente, mas ficam sem download.
- O repositório contém um serviço ClamAV em `scanner/server.js` e um blueprint Render em `render.yaml`; implantação, health check e conexão segura com a aplicação ainda precisam de comprovação operacional. Até a implantação, os arquivos continuam bloqueados para download até um resultado de scan `clean`.
- Auditoria administrativa e fluxo de solicitações formais fazem parte do escopo.
- Nenhum deploy em produção sem revisão e autorização explícita.

## Tecnologias

- Next.js 16.4.5
- React 19.2.0
- TypeScript 5.9.3
- Node.js 22.x
- Supabase Auth, PostgreSQL, Row Level Security (RLS), Realtime e Storage
- Vercel para hospedagem dos ambientes web
- Render previsto para hospedar o serviço ClamAV

## Documentação

### Documentação consolidada do produto e apresentação A3

Comece pelo [índice da documentação](Docs/00-indice-documentacao.md). A pasta **Docs/** reúne:

- visão geral do produto;
- requisitos funcionais e não funcionais;
- regras de negócio e casos de uso;
- critérios de aceitação e matriz de rastreabilidade;
- arquitetura, modelo de dados e segurança;
- roteiro completo para a apresentação A3;
- checklist dos slides, Issues e evidências;
- pendências e decisões que precisam ser resolvidas.

### Registros técnicos por etapa

A pasta **docs/** foi preservada e continua reunindo os registros técnicos de execução por etapa. Consulte [docs/STATUS-EXECUCAO.md](docs/STATUS-EXECUCAO.md), além dos documentos de autenticação, comunicação, SQA e preparação de release.

## Segurança

- Nunca versionar `SUPABASE_SECRET_KEY`, tokens ou credenciais.
- Variáveis privilegiadas devem ficar somente como segredos server-side.
- O acesso a mensagens e documentos deve respeitar as políticas RLS e a participação ativa na conversa.
- Testes de banco devem usar dados fictícios e transações revertidas quando aplicável.
- A presença do código ClamAV não comprova, por si só, que o serviço esteja implantado e operacional.
- Consulte [Docs/11-pendencias-e-decisoes.md](Docs/11-pendencias-e-decisoes.md) antes de declarar o projeto pronto para produção.
