# Etapa 6 — Integração e entrega

**Projeto:** ChatP — Comunicação Corporativa Privada da Calunga  
**Atualizado:** 01/12/2026

## Checklist de implementação e aceite

- [x] Conferir o estado das 70 Issues abertas por responsabilidade. Nenhuma foi fechada sem evidência de aceite.
- [x] Pesquisa de funcionários, grupos e mensagens com debounce, full-text em português, destaque e paginação por categoria.
- [x] Caixa de entrada com contagem integral de não lidas via RPC; filtros Tudo/Não lidas/Favoritas e Realtime.
- [x] Upload em Storage privado somente PDF/JPEG, limite 10 MiB, rate limit de 15 envios/hora por funcionário e download apenas após scan limpo.
- [x] Código do scanner ClamAV, health check, controle de idade de assinaturas, fail-closed, limite de concorrência, container sem root e teste EICAR.
- [x] RLS estrutural, grants do scanner reduzidos a colunas de scan e migrations alinhadas ao histórico Supabase.
- [x] Scripts SQL estruturais/regressões das Etapas 4, anexos, 5 e checklist 6 executados sem erro no Supabase de desenvolvimento; testes estruturais de anexos foram atualizados para conferir PDF/JPEG.
- [x] Roteiro de testes manuais para duas contas, autenticação, chat, anexos, admin, acessibilidade e smoke tests.
- [x] Minuta de operação/retenção/backup/LGPD criada; scripts de backup PostgreSQL e Storage criptografados com age adicionados.
- [ ] PRs #71, #72, #73 e #74 revisadas e aprovadas por responsáveis.
- [ ] PR #75 reconciliada com #72/#74 (está mergeable=false).
- [ ] SQA independente aprovada com evidências.
- [ ] Testar login/logout, recuperação e primeiro acesso no navegador.
- [ ] Testar conversa direta/grupo, persistência, Realtime e recibos com duas sessões.
- [ ] Testar isolamento de não participante, usuário desativado e anon no navegador.
- [ ] Testar filtros, paginação e append-only da auditoria na UI.
- [ ] Implantar o Blueprint ClamAV no Render, cadastrar segredo Supabase e token, e apontar as env vars do Preview.
- [ ] Testar PDFs/JPEG válidos e rejeição de outros formatos, MIME/assinaturas adulterados e arquivos acima de 10 MiB; executar EICAR no scanner implantado e upload/download com duas contas.
- [ ] Executar testes de acessibilidade, responsividade, carga e pentest independente.
- [ ] Configurar SMTP/integração Microsoft 365 e validar convite/recuperação ponta a ponta.
- [ ] TI/Jurídico aprovarem retenção, backup/restore, região/transferência internacional, acesso e notificações.
- [ ] Resolver ou aceitar formalmente alertas do Security Advisor, inclusive proteção contra senhas vazadas desativada no plano Free.
- [ ] Executar backup real, cópia de Storage e restore test em projeto isolado.
- [ ] Revisar variáveis de Production sem exibir segredos.
- [ ] Executar smoke tests no Preview final.
- [ ] Aprovação explícita do responsável antes de merge e publicação em Production.

## Situação de release

PRs #71–#75 permanecem abertas/Draft; PR #75 precisa reconciliação. Nenhuma PR foi mesclada e nenhum deploy Production foi feito. Anexos permanecem bloqueados para download até a verificação ClamAV resultar em `clean`. A implementação em código e as verificações SQL não substituem testes de navegador, aceite SQA ou aprovações de TI/Jurídico.