# Baseline de produto e backlog — ChatP

**Data:** 01/12/2026  
**Status:** proposta de trabalho para revisão do PO e stakeholders; não é aprovação formal da Kalunga.

## 1. Visão e objetivo

Disponibilizar uma aplicação privada de comunicação corporativa para funcionários autorizados da Kalunga, substituindo a dependência de mensageria pessoal para conversas internas. O produto contempla conversas individuais, grupos, mensagens, pesquisa, documentos permitidos e administração de contas.

**Fora de escopo:** acesso de clientes e fornecedores, uso como canal externo e publicação com dados reais antes do aceite formal.

## 2. Stakeholders e papéis

- Funcionários: usuários finais e participantes de conversas.
- TI: administração de contas, papéis, configurações e auditoria.
- SQA/Segurança: validação funcional, autorização, privacidade e evidências.
- PO/dono do produto: prioridade, escopo e aceite.
- Jurídico/Encarregado: retenção, base legal e transferência internacional.
- Tech Lead: arquitetura, segurança técnica e gate técnico.

Os nomes dos representantes e aprovadores formais ainda precisam ser registrados pelo cliente.

## 3. Requisitos funcionais resumidos

| ID | Requisito | Prioridade |
|---|---|---|
| RF-01 | Funcionário autorizado autentica e encerra sessão | Alta |
| RF-02 | Usuário realiza primeiro acesso e troca senha temporária | Alta |
| RF-03 | Usuário solicita recuperação de acesso | Alta |
| RF-04 | Funcionário pesquisa colegas e inicia conversa individual | Alta |
| RF-05 | Participantes enviam e recebem mensagens persistidas | Alta |
| RF-06 | Funcionário cria grupo e gere participantes conforme permissão | Alta |
| RF-07 | Sistema apresenta estados de envio/entrega/leitura quando aplicável | Média |
| RF-08 | Usuário pesquisa funcionários, grupos e mensagens dentro do escopo autorizado | Alta |
| RF-09 | Usuário envia e baixa apenas PDF/JPEG até 10 MiB, após scan limpo | Alta |
| RF-10 | TI administra funcionários, papéis e estado das contas | Alta |
| RF-11 | TI consulta auditoria, registros e configurações permitidas | Alta |
| RF-12 | Usuário alterna tema escuro/claro e usa interface responsiva | Média |

## 4. Requisitos não funcionais e regras de qualidade

- Segurança: autorização no servidor e RLS; bucket privado; segredos fora do cliente.
- Privacidade: funcionário só acessa conversas das quais participa; TI não recebe acesso transversal ao conteúdo.
- Arquivos: allowlist PDF/JPEG, limite 10 MiB, verificação antimalware fail-closed.
- Disponibilidade: falha de scanner bloqueia download, sem fallback permissivo.
- Usabilidade: estados de erro, vazio, carregamento e sucesso claros.
- Acessibilidade: teclado, foco visível, rótulos, contraste e zoom.
- Continuidade: backups criptografados e restore testado antes de release.
- LGPD: retenção, base legal e transferência internacional exigem aprovação formal; não declarar conformidade apenas por implementação.

## 5. Regras de negócio

1. Somente funcionários autorizados podem autenticar.
2. Clientes e fornecedores não têm contas nem acesso.
3. Participação ativa é necessária para ler mensagens e anexos de uma conversa.
4. Papel de TI não autoriza leitura indiscriminada de conversas.
5. Somente criador autorizado pode adicionar participantes a grupo, respeitando limite de 50 membros ativos.
6. Funcionário desativado não pode continuar operando com sessão antiga.
7. Apenas PDF/JPEG até 10 MiB são permitidos.
8. Anexo só pode ser baixado após scan `clean`.
9. Ações administrativas sensíveis devem ser auditadas.
10. Nenhuma alteração em Production sem autorização explícita.

## 6. Critérios gerais de aceite (Given / When / Then)

- **Autenticação:** Dado funcionário ativo, quando informa credenciais válidas, então entra; com credenciais inválidas ou conta desativada, acesso é negado.
- **Isolamento:** Dado usuário que não participa de uma conversa, quando tenta consultar mensagens ou anexos, então servidor/banco negam acesso.
- **Mensagem:** Dado dois participantes ativos, quando A envia mensagem, então ela persiste e B a recebe em tempo real; após recarga, histórico permanece.
- **Grupo:** Dado criador de grupo, quando adiciona funcionário ativo e respeita limite, então associação é registrada; 51º membro é recusado.
- **Anexo:** Dado PDF/JPEG permitido e scan limpo, quando participante solicita download, então recebe arquivo; formato não permitido, infectado ou scanner indisponível não pode ser baixado.
- **Administração:** Dado usuário TI, quando altera funcionário, então a ação autorizada é persistida e auditada; funcionário comum não consegue executar a mesma operação.
- **Tema:** Dado usuário que escolheu tema claro/escuro, quando navega e recarrega, então a preferência permanece quando o armazenamento do navegador permite.

## 7. Backlog por épicos e dependências

1. Fundação, identidade e segurança — base para todos os demais.
2. Autenticação e ciclo de vida de conta — depende de configuração de e-mail para convite/recuperação automática.
3. Administração e auditoria — depende de identidade, papéis e políticas de autorização.
4. Comunicação e grupos — depende de identidade, RLS e modelo de dados.
5. Documentos e antimalware — depende de Storage privado e serviço ClamAV implantado.
6. SQA e acessibilidade — depende de versão Preview estável, dados fictícios e cenários reproduzíveis.
7. Integração e release — depende de CI, testes E2E, backup/restore, aprovações e autorização de publicação.

## 8. Marcos e condições de saída

| Marco | Entregável | Condição de saída |
|---|---|---|
| M1 Fundação | Auth, RLS, migrations, ambientes | Revisão de segurança e regressão estrutural |
| M2 Administração | Funcionários, papéis, auditoria | Fluxos TI e bloqueio de usuário comum validados |
| M3 Comunicação | DM, grupos, pesquisa, Realtime | Duas sessões e terceiro não participante testados |
| M4 Documentos | PDF/JPEG, Storage, ClamAV | Scanner operacional, EICAR bloqueado, download autorizado |
| M5 SQA | Regressão, acessibilidade, segurança | Evidências e findings triados |
| M6 Release | Backup/restore, aprovações e checklist | Aceite PO/TI/SQA/Jurídico e autorização explícita |

## 9. Onboarding e recuperação

- Primeiro acesso deve permitir definir senha pessoal quando a conta exigir troca.
- Recuperação por link precisa retornar à página de redefinição, validar token e apresentar sucesso/erro.
- Link expirado ou reutilizado deve orientar nova solicitação.
- Convite e reenvio automático dependem de transporte de e-mail corporativo aprovado (Microsoft 365/SMTP ou Graph).
- Até a configuração do provedor, não afirmar que envio de e-mail está operacional.

## 10. Mudanças de escopo e rastreabilidade

Toda mudança deve registrar: solicitante, motivo, impacto em segurança/dados, prioridade, Issues afetadas, decisão do PO, dependências, versão e comunicação à equipe. Mudanças que afetem retenção, transferência internacional ou Production exigem aprovação dos responsáveis correspondentes.

## 11. Aceite e decisões pendentes

- PO/cliente deve confirmar prioridade e aceite dos requisitos.
- TI deve confirmar domínio corporativo, admins, provedor de e-mail e processo de desligamento.
- Segurança/SQA deve aceitar riscos e validar testes.
- Jurídico/Encarregado deve aprovar retenção e transferência internacional.
- Sessões com funcionários ainda precisam ser realizadas e registradas; este documento não inventa feedback de usuários.
