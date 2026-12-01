# Operação, retenção, backup e LGPD — proposta para aprovação

**Status:** minuta operacional; não representa política aprovada pela Calunga.
**Ambiente:** Supabase chatapp-dev, PostgreSQL 17.12, AWS us-east-2 (Ohio), plano Free; aplicação em Vercel Preview.

## Região e transferência internacional

O banco de desenvolvimento está em Ohio, EUA. O serviço antimalware foi configurado no Blueprint do Render para Ohio, mas ainda precisa ser implantado. Como há dados de funcionários no Brasil e armazenamento fora do país, TI, Segurança e Jurídico/Encarregado devem aprovar formalmente transferência internacional, base legal, contrato com operadores/suboperadores, medidas técnicas e informação aos titulares. Este documento não constitui parecer jurídico nem declaração de conformidade LGPD.

## Retenção — aprovação necessária

Não há exclusão automática. Esta escolha evita apagar mensagens, anexos ou evidências antes de política aprovada.

| Categoria | Comportamento atual | Decisão pendente |
|---|---|---|
| Mensagens e conversas | Persistência PostgreSQL e RLS por participante | Prazo, exceções legais e processo de eliminação |
| Documentos | Storage privado; download apenas após scan limpo; sem purga automática | Prazo, descarte seguro e retenção de cópias |
| Auditoria | Eventos append-only | Prazo e acesso restrito |
| Solicitações formais | Registros com trilha de auditoria | Prazo de atendimento e retenção de protocolos |
| Backups | Script manual de dump criptografado | Frequência, RPO/RTO, retenção, custódia e destino externo |

Até aprovação, manter a retenção atual e encaminhar pedidos de eliminação para TI/Jurídico; não apagar automaticamente.

## Backup do PostgreSQL

O plano Free do Supabase não oferece backups automáticos agendados nem PITR. O script scripts/backup-supabase.sh produz dump lógico custom-format e criptografa com age antes de salvar.

Requisitos do operador: pg_dump 17+, age, SUPABASE_DB_URL TLS e BACKUP_AGE_RECIPIENT (chave pública). A chave privada deve ficar fora do repositório e da Vercel. Exemplo:

    export SUPABASE_DB_URL='postgresql://<usuario>:<senha>@<host>:5432/postgres?sslmode=require'
    export BACKUP_AGE_RECIPIENT='<age1...>'
    ./scripts/backup-supabase.sh

O resultado fica em .local-backups/ (ignorado pelo Git), com permissões restritas, checksum SHA-256 e arquivo .dump.age. Transferir a cópia criptografada para cofre/armazenamento externo aprovado; nunca comitar nem compartilhar credenciais.

**Limite:** pg_dump inclui metadados Storage, mas não os objetos binários. Antes de o uso de anexos ser liberado, é preciso exportar e restaurar separadamente o bucket privado chat-attachments. Não declarar backup completo sem esse passo.

Backup, restore e agendamento ainda não foram executados. Primeiro restore deve ocorrer em projeto Supabase isolado, nunca sobre chatapp-dev ou Production.

Referência: https://supabase.com/docs/guides/platform/backups

## Acesso administrativo e desligamento

- A autorização vem do papel do perfil no banco; não confiar em user_metadata editável.
- Papel it_admin não concede acesso transversal ao conteúdo de conversas; RLS continua exigindo participação.
- O banco protege o último administrador ativo contra desativação/rebaixamento.
- Aprovar pelo menos dois administradores nominados, contas individuais, MFA do provedor, revisão trimestral e revogação imediata no desligamento.
- Solicitações de acesso/alteração devem passar pelo fluxo formal, com responsável, motivo, decisão e auditoria; evitar aprovação informal por mensagem.

MFA obrigatório, revisões periódicas e processo de desligamento dependem de aprovação e teste operacional; não são declarados configurados.

## Notificações e e-mail

O fluxo formal de solicitações e auditoria existe. O transporte de e-mail corporativo depende de configuração Microsoft 365 aprovada. Nenhum Resend foi integrado. TI deve escolher SMTP autenticado ou Microsoft Graph/Auth email hook, conta remetente, permissões mínimas, rotação e destinatários; depois testar convite, recuperação, notificação e reenvio. Não colocar segredos no Git, navegador ou chat.

## Riscos ainda abertos

- Proteção contra senhas vazadas permanece desativada no plano Free; controles locais não substituem checagem de senhas comprometidas.
- Security Advisor ainda apresenta avisos para RPCs SECURITY DEFINER; search_path vazio e grants foram revisados, mas a exceção precisa de aceite formal.
- Scanner ClamAV está implementado em código, mas serviço Render e URL/token do Preview ainda não foram provisionados. Sem isso, anexos ficam pending/error e o Storage bloqueia download.
- Pentest independente não foi executado e deve preceder Production.

## Aprovações necessárias

| Responsável | Aprovação |
|---|---|
| TI | Dono dos dados, admins, acesso, e-mail e custódia de backup |
| Segurança/SQA | Exceções Advisor, scanner, restore, pentest e aceite |
| Jurídico/Encarregado | Retenção, transferência internacional e base legal |
| PO/dono do produto | Escopo, prioridades e aceite funcional |
| Responsável pelo release | Autorização explícita de merge e Production |

Até aprovações e testes concluídos, manter em Preview e não usar documentos corporativos sensíveis.