# 3. Requisitos não funcionais

Os requisitos não funcionais descrevem atributos de qualidade e restrições técnicas do ChatApp Calunga. Cada requisito contém um critério verificável e o estado conhecido na branch de desenvolvimento.

## 3.1 Segurança e controle de acesso

- **RNF-001 — Autorização no servidor e no banco:** operações protegidas devem validar a identidade e o estado do perfil no servidor e nas políticas RLS. Não confiar somente em controles visuais da interface.  
  **Verificação:** revisar rotas, Server Actions, RPCs, grants e policies; executar cenários de usuário ativo, inativo, participante e não participante.  
  **Estado:** RLS/hardening e regressões SQL registrados como aprovados; testes manuais integrados ainda pendentes.

- **RNF-002 — Princípio do menor privilégio:** o papel anon não deve consultar dados privados nem executar operações administrativas; funções sensíveis devem restringir grants e validar identidade/participação.  
  **Verificação:** consultar grants e privilégios de execução, testar requisições sem sessão e inspecionar SECURITY DEFINER/SECURITY INVOKER.  
  **Estado:** verificações estruturais registradas; oito avisos genéricos de RPCs SECURITY DEFINER continuam exigindo revisão/aprovação formal.

- **RNF-003 — Proteção da sessão:** a sessão deve ser tratada no servidor usando cookies SSR e rotas protegidas; segredo administrativo não pode ser exposto no bundle do navegador.  
  **Verificação:** revisar lib/supabase/server, proxy, módulo admin server-only, variáveis de ambiente e comportamento de logout/expiração.  
  **Estado:** arquitetura implementada; regressão completa de sessão e expiração pendente.

## 3.2 Integridade e privacidade dos dados

- **RNF-004 — Integridade da auditoria:** eventos de auditoria devem ser append-only, sem edição ou exclusão pelo aplicativo.  
  **Verificação:** tentar UPDATE/DELETE e comprovar bloqueio por trigger; validar registro de eventos administrativos.  
  **Estado:** testes SQL da Etapa 5 documentados como aprovados.

- **RNF-005 — Isolamento de conversas e documentos:** mensagens, recibos e anexos devem ficar acessíveis apenas ao escopo autorizado; o bucket de documentos deve permanecer privado.  
  **Verificação:** testar acesso de participante, não participante, funcionário desativado e usuário anônimo; confirmar bucket public=false e policies Storage.  
  **Estado:** regressão SQL e verificação estrutural do bucket registradas; testes com duas contas em navegador ainda pendentes.

## 3.3 Arquivos e armazenamento

- **RNF-006 — Limite e allowlist de documentos:** o Storage deve aceitar somente PDF (`application/pdf`) e JPEG (`image/jpeg`), rejeitando outras extensões/MIME e arquivos acima de 10 MiB.  
  **Verificação:** testar PDF, JPEG `.jpg`/`.jpeg`, formatos não permitidos, MIME divergente, assinatura incompatível e tamanho acima do limite; verificar UI, Storage, RPC, trigger e servidor.  
  **Estado:** allowlist de dois MIME types e bloqueios no Storage/RPC/trigger implementados e confirmados estruturalmente; testes manuais com arquivos reais pendentes.

- **RNF-007 — Segurança de arquivos:** um arquivo não pode ser apresentado como verificado sem resultado de scanner real.  
  **Verificação:** sem ANTIVIRUS_SCAN_URL/ANTIVIRUS_SCAN_TOKEN, endpoint deve manter o status pendente e responder que o scanner não está configurado.  
  **Estado:** serviço ClamAV e endpoint existem no código da branch, com configuração declarada em render.yaml. A implantação/saúde no Render e a conexão com Vercel via ANTIVIRUS_SCAN_URL e ANTIVIRUS_SCAN_TOKEN precisam ser verificadas. O teste de assinatura básica no cliente não equivale a antivírus.

## 3.4 Compatibilidade e experiência

- **RNF-008 — Interface responsiva:** telas principais devem permanecer utilizáveis em desktop, tablet e celular.  
  **Verificação:** executar checklist visual por viewport, navegação por teclado, foco e contraste.  
  **Estado:** estilos responsivos presentes; validação completa de acessibilidade e dispositivos pendente.

- **RNF-009 — Consistência temporal:** datas e horários exibidos em áreas administrativas devem usar o fuso de negócio definido, atualmente indicado no código como America/Sao_Paulo.  
  **Verificação:** consultar eventos próximos à virada do dia e conferir filtros De/Até com horários locais.  
  **Estado:** filtros da auditoria implementados; reteste visual e de bordas de data pendente.

## 3.5 Manutenibilidade e entrega

- **RNF-010 — Build reproduzível:** o projeto deve executar validações automatizadas de dependências, TypeScript, ESLint e build.  
  **Verificação:** executar scripts lint, typecheck e build, além do workflow CI no commit candidato.  
  **Estado:** CI completa passou no commit 99764b3; isso não substitui a confirmação da execução completa no head mais recente da branch.

- **RNF-011 — Segredos protegidos:** chaves administrativas e tokens externos devem existir somente como variáveis secretas server-side, nunca em arquivos versionados ou variáveis públicas.  
  **Verificação:** revisar repositório, variáveis de ambiente e configuração do scanner; procurar exposição em NEXT_PUBLIC e logs.  
  **Estado:** orientação registrada; auditar cada ambiente antes da apresentação e antes de produção.

## 3.6 Segurança de produção e conformidade

A região Supabase foi registrada como us-east-2. A equipe deve solicitar avaliação jurídica e de privacidade sobre transferência internacional de dados, base legal, finalidade, retenção, transparência e direitos dos titulares conforme LGPD.

A proteção contra senhas vazadas permanece desativada no plano Free, conforme os registros de execução. O Security Advisor também apresenta avisos genéricos de RPCs SECURITY DEFINER. Não declarar esses alertas como resolvidos sem avaliação formal.

Criptografia em trânsito, criptografia em repouso, backup, restauração e retenção devem ser comprovados no ambiente e nos contratos/configurações dos provedores antes de declarar o produto apto para produção.
