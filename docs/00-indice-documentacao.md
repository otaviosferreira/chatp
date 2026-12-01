# Documentação do ChatApp Calunga

**Projeto:** ChatApp Calunga (ChatP)  
**Repositório:** https://github.com/otaviosferreira/chatp  
**Base de implementação documentada:** branch feat/etapa-4-comunicacao  
**Atualização desta documentação:** 01/12/2026  
**Disciplina:** Avaliação A3 — Projetos e Engenharia de Software, 2026.2

## Objetivo desta pasta

Esta pasta reúne a documentação funcional e técnica do produto e o roteiro para preparar a apresentação e os slides da A3. Sua organização segue a estrutura de referência utilizada no KALUM_app, adaptada ao escopo e ao estado real do ChatApp Calunga.

Esta pasta **docs/** é a fonte principal da documentação do projeto. Os documentos numerados de 00 a 11 reúnem a visão consolidada do produto, requisitos, critérios de aceitação, rastreabilidade e critérios acadêmicos da apresentação. Os registros técnicos por etapa também permanecem nesta pasta como material complementar, preservando o histórico de implementação, testes e operação.

## Documentos

| Arquivo | Conteúdo |
|---|---|
| [01-visao-geral-produto.md](./01-visao-geral-produto.md) | Problema, objetivo, usuários, escopo, arquitetura e estado do produto |
| [02-requisitos-funcionais.md](./02-requisitos-funcionais.md) | Requisitos funcionais identificados por RF |
| [03-requisitos-nao-funcionais.md](./03-requisitos-nao-funcionais.md) | Segurança, integridade, privacidade, compatibilidade e qualidade |
| [04-regras-de-negocio.md](./04-regras-de-negocio.md) | Regras, perfis, permissões e restrições do negócio |
| [05-casos-de-uso-e-fluxos.md](./05-casos-de-uso-e-fluxos.md) | Atores, pré-condições, fluxos principais e exceções |
| [06-criterios-de-aceitacao.md](./06-criterios-de-aceitacao.md) | Cenários verificáveis no formato Dado/Quando/Então |
| [07-arquitetura-modelo-dados-seguranca.md](./07-arquitetura-modelo-dados-seguranca.md) | Stack, arquitetura, entidades, RLS, Storage e segurança |
| [08-matriz-rastreabilidade.md](./08-matriz-rastreabilidade.md) | Relação entre requisitos, casos de uso, testes e evidências |
| [09-roteiro-apresentacao-a3.md](./09-roteiro-apresentacao-a3.md) | Conteúdo exigido em cada bloco de slides e orientação de fala |
| [10-checklist-slides-e-evidencias.md](./10-checklist-slides-e-evidencias.md) | Checklist de preenchimento, prints, Issues, PRs e validações |
| [11-pendencias-e-decisoes.md](./11-pendencias-e-decisoes.md) | Pendências, riscos, divergências documentais e condições de liberação |

## Documentação técnica complementar

- [Especificação técnica da Etapa 1](./ETAPA-1-ESPECIFICACAO-TECNICA.md)
- [Autenticação e administração — Etapa 2/3](./ETAPA-2-AUTENTICACAO.md)
- [Comunicação — Etapa 4](./ETAPA-4-COMUNICACAO.md)
- [SQA e segurança — Etapa 5](./ETAPA-5-SQA-SEGURANCA.md)
- [Integração e preparação de release — Etapa 6](./ETAPA-6-INTEGRACAO-RELEASE.md)
- [Status de execução](./STATUS-EXECUCAO.md)

## Convenções de status

- **Implementado na branch:** existe código ou configuração na branch de desenvolvimento, mas isso não significa que foi integrado à branch principal ou liberado em produção.
- **Validado por teste:** há evidência de teste automatizado/SQL ou de execução registrada.
- **Validação manual pendente:** falta evidência de execução real no navegador ou em ambiente integrado.
- **Pendente:** decisão, implementação ou validação ainda não concluída.
- **Atenção:** há uma limitação ou risco que precisa ser informado na apresentação.

## Controle e interpretação

A implementação documentada está na branch de desenvolvimento e associada a uma Pull Request ainda em rascunho. A branch principal não deve ser tratada como se já contivesse todas as entregas da branch de desenvolvimento. Antes da apresentação, consulte também o status atualizado das Pull Requests e das Issues.

Os requisitos descrevem o comportamento esperado do produto. O estado de implementação e de validação é registrado separadamente para evitar apresentar uma funcionalidade planejada como se estivesse concluída ou aprovada.

Mudanças no escopo devem ser aprovadas pelo Product Owner e refletidas nos requisitos, regras, critérios de aceitação e matriz de rastreabilidade.
