# 10. Checklist dos slides e das evidências

Use este checklist antes de considerar a apresentação pronta. Os critérios foram extraídos do modelo oficial anexado para a A3 e complementados com os requisitos documentados do ChatApp Calunga.

## 10.1 Checklist da capa

- [ ] Número da equipe preenchido.
- [ ] Nome do professor e data preenchidos.
- [ ] Nome do produto e logo/símbolo incluídos.
- [ ] Todos os integrantes aparecem na capa.
- [ ] Nome e RA de cada integrante conferidos.
- [ ] Função de cada integrante identificada.
- [ ] Não há texto entre colchetes nem campos de exemplo.

## 10.2 Checklist do Product Owner

- [ ] Slide PO-01 contém nome, logo, frase de proposta de valor e print real da primeira tela.
- [ ] Print corresponde à versão do Preview usada na apresentação.
- [ ] Slide PO-02 apresenta metodologia e somente práticas realmente adotadas.
- [ ] Slide PO-03 identifica Next.js como framework e explica o motivo real da escolha.
- [ ] Vercel é descrita como hospedagem e Supabase como backend/dados, não como framework.
- [ ] Slide PO-04 apresenta três regras de negócio numeradas, explicadas e acompanhadas de exemplo.
- [ ] PO está preparado para responder perguntas ao final do bloco.

## 10.3 Checklist do Líder Técnico

- [ ] Slide TL-01 apresenta exatamente cinco requisitos funcionais, com códigos RF.
- [ ] Cada RF explica ação do usuário e resposta do sistema.
- [ ] Slide TL-02 apresenta cinco requisitos não funcionais, com códigos RNF.
- [ ] Cada RNF inclui critério verificável e forma de avaliação.
- [ ] Slide TL-03 contém diagrama UML real, legível, com tipo e finalidade corretos.
- [ ] Diagramas usados no slide correspondem a artefatos existentes e revisados pela equipe.
- [ ] Slide TL-04 relaciona pelo menos três recursos do framework com partes reais do aplicativo.
- [ ] Líder Técnico está preparado para responder perguntas ao final do bloco.

## 10.4 Checklist individual de DEV

Para cada desenvolvedor, duplicar e preencher os quatro slides:
- [ ] Slide 1: nome, uma Issue real, print legível, link e contribuição individual.
- [ ] Slide 2: RF e RNF relacionados à mesma Issue.
- [ ] Slide 3: resultado esperado e critério de aceite verificável.
- [ ] Slide 4: resultado obtido, comparação, evidência real e pendências.
- [ ] O mesmo número/título de Issue é mantido nos quatro slides.
- [ ] Não atribuir ao apresentador trabalho executado exclusivamente por outra pessoa.
- [ ] Se o resultado for parcial, informar exatamente o que faltou.
- [ ] Desenvolvedor preparado para perguntas após o bloco.

## 10.5 Checklist individual de SQA

Para cada analista de SQA, duplicar e preencher os quatro slides:
- [ ] Slide 1: Issue real, cenário de validação, responsabilidade, print e link.
- [ ] Slide 2: RF e RNF ligados ao cenário de teste.
- [ ] Slide 3: ambiente, pré-condições, ação, esperado e critério de aceite.
- [ ] Slide 4: resultado real, comparação e evidência (captura, relatório, log ou resultado de teste).
- [ ] Identificar se a evidência é SQL, CI/build, teste manual, integração ou E2E.
- [ ] Informar limitações do teste e cenários ainda não executados.
- [ ] Não usar build READY como prova de teste funcional ou de segurança.
- [ ] Manter a mesma Issue nos quatro slides.
- [ ] SQA preparado para perguntas após o bloco.

## 10.6 Checklist individual de UX

Para cada profissional de UX, duplicar e preencher os quatro slides:
- [ ] Slide 1: Issue real, problema de uso/decisão de design, print e link.
- [ ] Slide 2: RF e RNF ligados à experiência ou fluxo.
- [ ] Slide 3: experiência esperada e critério de aceite.
- [ ] Slide 4: protótipo, fluxo, antes/depois ou evidência de validação.
- [ ] Explicar como a decisão melhora clareza, prevenção de erro, acessibilidade ou responsividade.
- [ ] Distinguir protótipo de funcionalidade implementada.
- [ ] Manter a mesma Issue nos quatro slides.
- [ ] UX preparado para perguntas após o bloco.

## 10.7 Evidências aceitas e cuidados

Evidências úteis:
- captura da aplicação em Preview;
- captura da Issue com número e título visíveis;
- link direto da Issue;
- Pull Request e trecho de alteração;
- resultado de workflow GitHub Actions;
- resultado dos testes SQL;
- relatório de teste manual;
- protótipo ou fluxo de UX;
- comparação visual antes/depois.

Cuidados:
- usar imagens legíveis, sem excesso de texto;
- não expor e-mails, credenciais, tokens, chaves, IDs sensíveis ou dados pessoais de funcionários;
- não usar capturas de ambientes diferentes sem identificar a versão;
- mostrar resultados reais, não telas conceituais como se estivessem implementadas;
- quando uma validação estiver pendente, escrever “pendente” e explicar a próxima ação.

## 10.8 Checklist final do arquivo

- [ ] A sequência segue o modelo: capa, PO, Líder Técnico, DEV(s), SQA(s), UX(s), obrigado.
- [ ] Cada DEV, SQA e UX tem quatro slides.
- [ ] Nenhum integrante foi omitido.
- [ ] O mesmo card é usado nos quatro slides da pessoa.
- [ ] A numeração e os códigos RF/RNF/RN/CA estão consistentes com a documentação.
- [ ] Os diagramas são legíveis e corretamente identificados.
- [ ] Os links de Issues/PRs abrem o card certo.
- [ ] A apresentação distingue implementação, validação e pendência.
- [ ] O slide “Obrigado!” está por último.
- [ ] O arquivo foi aberto em outro computador para verificar fontes, imagens, links e alinhamento.

## 10.9 Afirmações que exigem cautela

Não afirmar que:
- a aplicação já foi publicada em produção;
- todas as Pull Requests já foram mescladas;
- o serviço ClamAV está operacional e validou arquivos limpos/infectados, sem evidência de deploy, health check e integração ponta a ponta;
- entrega SMTP/convites/recuperação por e-mail está totalmente validada;
- testes em duas sessões independentes já passaram;
- acessibilidade, carga ou teste de intrusão estão aprovados;
- a allowlist PDF/JPEG foi aplicada na interface, no Storage e no banco, mas os testes manuais com arquivos reais ainda estão pendentes;
- o build, isoladamente, comprova todas as funcionalidades.

A apresentação deve comunicar com precisão o que foi construído, testado, demonstrado e o que continua pendente.


## Identidade visual Kalunga e modos de tema — 01/12/2026
- [ ] Capturar tela de login com o wordmark Kalunga no modo escuro.
- [ ] Capturar caixa de conversas, chat e painel de TI nos modos escuro e claro.
- [ ] Demonstrar a troca global de tema e a persistência após recarga.
- [ ] Registrar resultado de contraste, teclado, leitor de tela e responsividade.
- [ ] Identificar as capturas com branch/commit e não apresentá-las como aceite final antes da validação manual.

Implementação acompanhada pela [PR #77](https://github.com/otaviosferreira/chatp/pull/77), ainda em Draft.
