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
| Backups | Scripts manuais para PostgreSQL e objetos do Storage, criptografados com age | Frequência, RPO/RTO, retenção, custódia, destino externo e restore test |

Até aprovação, manter a retenção atual e encaminhar pedidos de eliminação para TI/Jurídico; não apagar automaticamente.

## Backup do PostgreSQL

O plano Free do Supabase não oferece backups automáticos agendados nem PITR. Foram adicionados dois exportadores: scripts/backup-supabase.sh gera dump lógico custom-format PostgreSQL; scripts/backup-storage.mjs (npm run backup:storage) exporta recursivamente os objetos do bucket privado chat-attachments. Ambos criptografam com age e geram checksum SHA-256.

Requisitos do operador: pg_dump 17+, age, SUPABASE_DB_URL TLS e BACKUP_AGE_RECIPIENT (chave pública). A chave privada deve ficar fora do repositório e da Vercel. Exemplo:

    export SUPABASE_DB_URL='postgresql://<usuario>:<senha>@<host>:5432/postgres?sslmode=require'
    export BACKUP_AGE_RECIPIENT='<age1...>'
    ./scripts/backup-supabase.sh

Os resultados ficam em .local-backups/ (ignorado pelo Git), com permissões restritas, checksum SHA-256: arquivo .dump.age para o banco e .tar.gz.age para Storage. O dump mantém ACLs (sem ownership fixo), e o tar preserva a hierarquia dos object paths. Transferir as cópias criptografadas para cofre externo aprovado; nunca comitar nem compartilhar credenciais.

**Limite:** pg_dump inclui metadados Storage, mas não os objetos binários. A exportação binária agora existe em script separado; a cópia completa só pode ser declarada após executar ambos os scripts no mesmo ciclo, preservar os dois checksums e realizar restore conjunto em ambiente isolado.

Exemplo de exportação Storage em terminal seguro:

    export SUPABASE_URL='https://<project-ref>.supabase.co'
    export SUPABASE_SECRET_KEY='<chave secreta somente no terminal seguro>'
    export BACKUP_AGE_RECIPIENT='<age1...>'
    npm run backup:storage

A chave privada age permanece com o custodiante do backup; não colocar SUPABASE_SECRET_KEY em Vercel, Git ou chat. Os scripts não foram executados. O restore deve ser manual e revisado: descriptografar os artefatos em diretório temporário seguro, restaurar o dump com pg_restore em banco Supabase isolado e carregar os objetos do tar no bucket privado correspondente. Nunca use `--clean`/sobrescrita em chatapp-dev ou Production. O primeiro restore deve ocorrer em projeto isolado, com validação de RLS, contagem de objetos, paths, downloads e checksum.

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