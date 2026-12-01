# 9. Roteiro da apresentação A3

Este roteiro foi elaborado a partir do arquivo-modelo oficial anexado para a Avaliação A3 — 2026.2, Projetos e Engenharia de Software. A equipe deve manter a ordem e os blocos de slides previstos no modelo, preencher os campos entre colchetes e inserir evidências reais do ChatApp Calunga.

## 9.1 Capa

Preencher todos os campos do modelo:
- nome da avaliação e disciplina;
- número da equipe;
- nome do professor: Fábio Cerqueira;
- data da apresentação;
- nome de cada integrante;
- RA de cada integrante;
- função de cada integrante: PO, Líder Técnico, DEV, SQA ou UX;
- nome do produto e identidade visual do app;
- logotipo/símbolo utilizado pelo produto.

Não deixar campos entre colchetes. Conferir nomes, grafia e RAs antes de exportar o arquivo.

## 9.2 Bloco 01 — Product Owner

### Slide PO-01 — Nome, logo e primeira tela

O PO apresenta:
- nome do app: ChatApp Calunga;
- marca/logotipo;
- uma frase que explique o problema resolvido e para quem;
- captura real da primeira tela do aplicativo.

Sugestão de frase, para aprovação do PO: “Canal corporativo de comunicação interna para funcionários da Calunga, com conversas, grupos e administração controlada.”

Usar captura do Preview atual. Se utilizar o mockup de celular do modelo, inserir a captura na área clara sem remover o contorno do mockup.

### Slide PO-02 — Metodologia utilizada

O modelo pede o nome da metodologia e as práticas realmente adotadas. A documentação do projeto evidencia:
- desenvolvimento dividido em etapas;
- entregas técnicas versionadas por migrations;
- aprovação/gate explícito antes de avançar etapas;
- revisão por Pull Requests;
- validações SQL, CI e atividades de SQA;
- registro de pendências e evidências.

A equipe deve validar se esse processo foi adotado como metodologia formal e nomeá-lo corretamente. Não declarar Scrum, Kanban ou outra metodologia sem demonstrar rituais, papéis e práticas realmente utilizados.

### Slide PO-03 — Framework utilizado

Framework identificado no código: **Next.js 16.4.5**, com React 19.2.0 e TypeScript 5.9.3.

Explicar como o framework ajudou:
- App Router organiza as rotas da aplicação;
- renderização no servidor e integração SSR apoiam a validação de sessão;
- Server Actions e Route Handlers permitem operações e endpoints no servidor.

Supabase é plataforma de backend/dados e Vercel é hospedagem; não apresentar nenhum deles como framework frontend.

O modelo pede a justificativa da escolha. A equipe deve confirmar com quem tomou a decisão por que Next.js foi escolhido e ajustar a explicação para refletir a decisão real, não uma justificativa presumida.

### Slide PO-04 — Três regras de negócio

Apresentar três regras com nome, condição, regra e exemplo. Sugestão de seleção:
1. **Acesso interno:** somente funcionários cadastrados e ativos podem acessar a aplicação.
2. **Conversas e grupos:** o sistema permite conversa direta e grupo interno, respeitando o limite de 50 participantes e as permissões do criador.
3. **Privacidade do conteúdo:** apenas participantes ativos podem consultar mensagens e documentos da conversa; o painel de TI não representa acesso automático a conversas alheias.

Ao final deste bloco, o PO deve responder às perguntas do professor.

## 9.3 Bloco 02 — Líder Técnico

### Slide TL-01 — Cinco requisitos funcionais

Selecionar cinco requisitos deste documento e explicar a ação do usuário e a resposta do sistema. Sugestão:
- RF-001 — Login corporativo.
- RF-010 — Conversa direta idempotente.
- RF-011 — Criação e administração de grupos.
- RF-013 — Envio de mensagens textuais.
- RF-019/RF-021 — Envio de documentos e limite de tamanho.

Manter os códigos RF utilizados nos documentos e na matriz de rastreabilidade. Informar quando uma função está implementada na branch mas ainda depende de validação manual.

### Slide TL-02 — Cinco requisitos não funcionais

Selecionar cinco RNFs e explicar a condição de qualidade/restrição e como ela pode ser verificada. Sugestão:
- RNF-001 — Autorização no servidor e no banco.
- RNF-002 — Princípio do menor privilégio.
- RNF-003 — Proteção da sessão.
- RNF-004 — Integridade da auditoria.
- RNF-005 — Isolamento de conversas e documentos.

Não basta dizer “o sistema é seguro”. Mostrar a evidência: RLS, grants, testes de acesso, triggers e estado da validação.

### Slide TL-03 — Diagramas UML

O modelo solicita o tipo de diagrama, sua finalidade e uma imagem legível. A equipe deve:
- inserir o diagrama realmente criado;
- nomear corretamente sua notação;
- explicar qual parte do sistema ele representa;
- explicar por que foi útil para o desenvolvimento.

Não foi localizado arquivo UML na branch analisada. Portanto, a imagem precisa ser localizada/criada e revisada antes da apresentação. Sugestões de diagramas compatíveis com o produto: diagrama de classes para entidades centrais e diagrama de sequência para envio/entrega de mensagem. Não afirmar que já foram utilizados se ainda não tiverem sido produzidos.

Se houver mais de um diagrama, duplicar o slide para garantir legibilidade.

### Slide TL-04 — Recursos do framework

Relacionar cada recurso a uma parte concreta do ChatApp. Sugestões:
- **REC-01 — App Router:** organização das páginas de login, conversas, administração e solicitações.
- **REC-02 — Server Actions/Route Handlers:** execução de ações protegidas e endpoints no servidor.
- **REC-03 — SSR e proxy de sessão:** leitura/renovação da sessão por cookies e proteção de rotas.

O Líder Técnico deve responder às perguntas do professor ao final do bloco.

## 9.4 Bloco 03 — DEV (quatro slides por desenvolvedor)

Cada desenvolvedor deve duplicar o bloco de quatro slides e usar uma Issue na qual realmente trabalhou. A mesma Issue deve aparecer nos quatro slides daquele integrante.

### Slide DEV-01 — O card em que trabalhei

Informar:
- nome do apresentador;
- número e título da Issue;
- responsabilidade individual;
- print legível da Issue;
- link direto para o card.

### Slide DEV-02 — Requisitos trabalhados

Para a mesma Issue:
- identificar o requisito funcional (RF-XX);
- identificar o requisito não funcional (RNF-XX);
- explicar como a Issue atende ou influencia cada requisito.

Utilizar os códigos da documentação e da matriz.

### Slide DEV-03 — Resultado esperado

Para a mesma Issue:
- descrever o comportamento/entrega prevista antes da execução;
- declarar o critério de aceite que indicaria sucesso.

O critério deve ser verificável, não uma frase genérica.

### Slide DEV-04 — Resultado obtido

Para a mesma Issue:
- explicar o que foi implementado;
- comparar o esperado com o resultado real;
- informar diferenças, limitações ou pendências;
- inserir print da funcionalidade, trecho de PR ou demonstração.

Se a entrega foi parcial, declarar o que faltou. Ao final do bloco, responder às perguntas do professor.

## 9.5 Bloco 03 — SQA (quatro slides por analista)

O analista de SQA deve duplicar o bloco de quatro slides e utilizar uma Issue de teste/qualidade na qual realmente trabalhou. A mesma Issue deve aparecer nos quatro slides.

### Slide SQA-01 — O card em que trabalhei

Informar nome, Issue, cenário de validação e responsabilidade individual. Inserir print legível e link direto da Issue.

### Slide SQA-02 — Requisitos trabalhados

Relacionar RF e RNF que o cenário valida. Explicar por que o teste é necessário para aquele requisito.

### Slide SQA-03 — Resultado esperado

Descrever:
- pré-condição/dados de teste;
- ação executada;
- resultado esperado;
- critério de aceite.

Preferir cenários positivos, negativos e de limite quando fizerem sentido para a Issue.

### Slide SQA-04 — Resultado obtido

Apresentar:
- o que foi executado;
- resultado real;
- comparação esperado × obtido;
- evidência de teste, relatório, log ou captura.

Distinguir teste SQL, CI/build e teste manual de navegador. Um teste transacional SQL não comprova sozinho o funcionamento visual/Realtime em dois navegadores. Se houver falha ou validação parcial, explicar. Ao final, responder às perguntas do professor.

## 9.6 Bloco 03 — UX (quatro slides por profissional)

O profissional de UX deve duplicar o bloco de quatro slides e utilizar uma Issue na qual realmente trabalhou. A mesma Issue deve aparecer nos quatro slides.

### Slide UX-01 — O card em que trabalhei

Informar nome, Issue, problema de uso investigado e decisão de design/responsabilidade. Inserir print e link direto.

### Slide UX-02 — Requisitos trabalhados

Relacionar RF e RNF tratados pelo fluxo/protótipo/interface e explicar a ligação com a Issue.

### Slide UX-03 — Resultado esperado

Explicar qual experiência/fluxo deveria existir e como seria reconhecido o sucesso. Citar critério de aceite verificável, por exemplo: ação principal clara, retorno de erro compreensível, foco navegável ou layout sem overflow.

### Slide UX-04 — Resultado obtido

Mostrar fluxo, protótipo, antes/depois ou evidência de validação. Comparar o esperado com o observado e declarar melhorias/pendências. Se a proposta não foi implementada, não apresentá-la como funcionalidade pronta. Ao final, responder às perguntas do professor.

## 9.7 Encerramento

Manter o slide “Obrigado!” por último, como orienta o modelo.

## 9.8 Ordem final

1. Capa e identificação da equipe.
2. Quatro slides do PO.
3. Quatro slides do Líder Técnico.
4. Quatro slides de cada DEV.
5. Quatro slides de cada SQA.
6. Quatro slides de cada UX.
7. Encerramento.

Quando houver mais de um DEV, SQA ou UX, duplicar o respectivo bloco de quatro slides para cada pessoa. O total de slides depende do número de integrantes em cada função; o modelo não deve ser reduzido para omitir integrantes.
