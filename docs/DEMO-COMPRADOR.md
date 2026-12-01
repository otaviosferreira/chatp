# Demonstração do ChatP — Kalunga

## Objetivo
Apresentar o ChatP como uma demonstração navegável de comunicação corporativa privada para colaboradores da Kalunga.

## Links para a apresentação
- Repositório: https://github.com/otaviosferreira/chatp
- Pull request da identidade visual: https://github.com/otaviosferreira/chatp/pull/77
- Preview Vercel (versão publicada anteriormente): https://chatp-bnzivbnkp-otavioferreira-5984s-projects.vercel.app
- Status técnico: [STATUS-EXECUCAO.md](./STATUS-EXECUCAO.md)
- Checklist de validação: [ETAPA-6-TESTES-MANUAIS.md](./ETAPA-6-TESTES-MANUAIS.md)

## Roteiro sugerido (5–8 minutos)
1. **Produto:** explique que o sistema é destinado à comunicação interna entre colaboradores, não a clientes ou fornecedores.
2. **Identidade:** apresente a marca Kalunga e alterne entre tema claro e escuro.
3. **Conversas:** demonstre a navegação da área principal, conversas individuais e grupos, conforme os fluxos disponíveis no ambiente.
4. **Administração:** mostre a estrutura do painel administrativo e os controles de gestão/auditoria disponíveis para a conta de demonstração.
5. **Engenharia:** abra o repositório, mostre a organização por etapas, documentação, Issues e Pull Requests. Explique que as mudanças são trabalhadas em branches e revisadas por PR.
6. **Qualidade e segurança:** mostre o checklist e diferencie funcionalidades implementadas de validações ainda pendentes.

## Como apresentar o GitHub
- Comece pela página principal do repositório e pela documentação.
- Abra a lista de Issues para mostrar rastreabilidade do trabalho.
- Abra os PRs para demonstrar separação por etapa, revisão e histórico de alterações.
- Mostre a branch `feat/identidade-kalunga-tema` e o PR #77 como trilha da identidade visual.
- Não apresente PR aberto como código integrado à branch principal.

## Limitações que devem ser comunicadas com transparência
- Este ambiente é um Preview, não uma versão de produção.
- A integração final das branches ainda exige resolução e validação dos conflitos identificados; nenhum merge deve ser presumido.
- O serviço externo de análise antivírus ainda depende de implantação e configuração.
- O transporte de e-mail corporativo Microsoft 365 ainda depende de configuração.
- Testes de aceitação com contas distintas, e-mail real, anexos e recuperação de senha precisam ser executados no ambiente preparado.
- A proteção de senha vazada do Supabase permanece como pendência conhecida no plano Free.

## Mensagem de posicionamento
O ChatP demonstra a proposta funcional e a estrutura técnica de uma plataforma corporativa privada. A demonstração não deve ser confundida com aceite final de produção: os itens pendentes estão documentados e devem ser concluídos e validados antes da liberação operacional.
