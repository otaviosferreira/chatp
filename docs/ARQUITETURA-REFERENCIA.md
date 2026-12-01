# Arquitetura de referência — ChatP

**Data:** 01/12/2026  
**Repositório:** `otaviosferreira/chatp`  
**Branch:** `feat/identidade-kalunga-tema`  
**Escopo:** aplicação de comunicação interna para funcionários autorizados. Não inclui acesso de clientes ou fornecedores.

## Stack confirmada

- **Aplicação web:** Next.js, React e TypeScript.
- **Identidade e backend de dados:** Supabase Auth e PostgreSQL.
- **Arquivos:** Supabase Storage em bucket privado.
- **Atualização em tempo real:** Supabase Realtime.
- **Hospedagem e Preview:** Vercel.
- **Verificação antimalware:** serviço ClamAV em container, previsto para execução no Render; a implantação operacional e as variáveis de integração ainda estão pendentes.

## Visão de componentes

```mermaid
flowchart TD
  U[Funcionário autorizado] --> V[Vercel - Next.js]
  V --> A[Supabase Auth]
  V --> DB[(Supabase PostgreSQL)]
  V --> RT[Supabase Realtime]
  V --> ST[Supabase Storage privado]
  ST --> SC[Serviço ClamAV - Render planejado]
  SC --> ST
  DB --> RLS[Políticas RLS e funções SQL]
  RLS --> DB
```

## Limites de responsabilidade

| Componente | Responsabilidade | Limite de confiança |
|---|---|---|
| Next.js / React | Interface, navegação, validação de experiência e chamadas autenticadas | A interface não é autoridade de autorização; toda operação sensível deve ser validada no servidor/banco |
| Supabase Auth | Identidade, sessão, confirmação e recuperação de acesso | Tokens e credenciais não devem ser registrados em logs |
| PostgreSQL | Persistência de perfis, conversas, mensagens, grupos, anexos e auditoria | RLS, constraints e funções SQL controlam acesso e integridade |
| Supabase Realtime | Propagar eventos autorizados de conversas e anexos | A assinatura não substitui as políticas de autorização |
| Supabase Storage | Armazenar objetos em bucket privado | Download condicionado a participante ativo, formato permitido e verificação antimalware limpa |
| Vercel | Hospedar aplicação e executar rotas/ações server-side | Segredos somente em variáveis de ambiente do servidor; Preview separado de Production |
| ClamAV / Render | Verificar conteúdo dos anexos | Integração ainda depende de provisionamento, URL/token no Preview e teste EICAR |

## Fluxos principais

### Autenticação
1. Funcionário envia credenciais pela interface.
2. Supabase Auth valida a identidade e estabelece a sessão.
3. Rotas e operações protegidas consultam a sessão e as permissões no servidor.
4. PostgreSQL aplica RLS às consultas e mutações.
5. Logout encerra a sessão; rotas protegidas devem negar acesso sem sessão válida.

### Mensagens e grupos
1. Usuário autenticado solicita conversa ou grupo.
2. Backend valida participação e permissões.
3. PostgreSQL persiste as mensagens e metadados.
4. RLS restringe leitura e escrita aos participantes autorizados.
5. Realtime propaga eventos respeitando as políticas de acesso.

### Anexos
1. Interface aceita apenas PDF (.pdf, application/pdf) e JPEG (.jpg/.jpeg, image/jpeg), até 10 MiB.
2. Backend valida extensão, MIME e assinatura; o objeto permanece em bucket privado.
3. O estado do scanner controla a disponibilidade do arquivo.
4. Download só é permitido a participante ativo, com formato aprovado e `scan_status = clean`.
5. Se o scanner estiver indisponível ou falhar, o fluxo deve bloquear o download (fail-closed).

## Segurança e privacidade

- Aplicação destinada somente a funcionários autorizados.
- RLS é a fronteira de autorização no banco; esconder controles na interface não é suficiente.
- Segredos de serviço devem permanecer em variáveis server-side e nunca no cliente ou no repositório.
- Storage deve permanecer privado; URLs e operações de download devem respeitar a participação na conversa.
- Logs e auditoria não devem expor senhas, tokens ou conteúdo privado desnecessário.
- Dados de desenvolvimento e testes devem ser fictícios.

## Ambientes

- **Desenvolvimento:** projeto Supabase `chatapp-dev`.
- **Preview:** Vercel Preview associado às branches/PRs.
- **Production:** não publicar nem alterar sem aprovação explícita.
- **Scanner:** serviço Render ainda não provisionado; uploads permanecem bloqueados para download até scan limpo.

## Decisões e limitações ainda abertas

1. Proteção contra senhas vazadas do Supabase Auth continua desativada no plano Free; registrar como risco pendente.
2. Oito avisos de RPCs `SECURITY DEFINER` foram revisados tecnicamente, mas aguardam aprovação formal.
3. SMTP/Microsoft 365 ainda não está configurado para recuperação e convites por e-mail.
4. Render, `ANTIVIRUS_SCAN_URL` e `ANTIVIRUS_SCAN_TOKEN` ainda precisam ser configurados no Preview.
5. Testes E2E com duas sessões, isolamento por terceiro, acessibilidade, carga, backup/restore e pentest independente continuam pendentes.
6. Esta arquitetura descreve o estado documentado; não constitui aprovação de segurança, aceite funcional ou autorização de release.

## Referências

- [Status de execução](./STATUS-EXECUCAO.md)
- [Roteiro de testes manuais](./ETAPA-6-TESTES-MANUAIS.md)
- [Operação, retenção, backup e LGPD](./OPERACAO-RETENCAO-BACKUP-LGPD.md)
- [PR #77 — identidade Kalunga e temas](https://github.com/otaviosferreira/chatp/pull/77)
