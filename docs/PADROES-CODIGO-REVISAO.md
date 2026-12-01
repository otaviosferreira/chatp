# Padrões de código e revisão — ChatP

**Base observada:** `package.json`, `tsconfig.json`, `eslint.config.mjs` e `.github/workflows/ci.yml` na branch `feat/identidade-kalunga-tema`.

## Stack e versões do projeto

- Node.js 22.x.
- Next.js 16.4.5, React 19.2.0 e TypeScript 5.9.3.
- Supabase JS 2.114.0 e Supabase SSR 0.12.7.
- ESLint 9.39.1 com configurações Core Web Vitals e TypeScript do Next.js.

## Regras obrigatórias

1. Manter TypeScript em modo `strict`; não introduzir `any` sem justificativa técnica documentada.
2. Preferir componentes e funções pequenos, com responsabilidade única e nomes que expressem intenção.
3. Validar dados de entrada no servidor; validação visual no cliente não substitui autorização.
4. Não expor chaves Supabase de serviço, tokens, senhas ou segredos no bundle do navegador, commits, logs ou mensagens de erro.
5. Operações sobre dados privados devem respeitar autenticação, autorização no servidor e RLS no PostgreSQL.
6. Erros devem ser tratados com mensagens seguras, sem revelar existência de contas, conteúdo privado ou detalhes internos.
7. Mudanças de banco devem ser entregues por migration versionada; não editar histórico aplicado sem migration corretiva.
8. Mudanças de Storage devem manter bucket privado e aplicar allowlist PDF/JPEG e verificação antimalware fail-closed.
9. Mudanças de UI devem considerar teclado, foco visível, rótulos, contraste, tema escuro/claro e viewport móvel.
10. Dependências novas precisam de justificativa e revisão de risco/licença; auditoria de dependências é gate da CI.

## Comandos locais antes de abrir PR

```bash
npm install
npm audit --audit-level=high
npm run typecheck
npm run lint
npm run build
```

Para alterações no scanner/backup, executar também:

```bash
node --check scanner/server.js
sh -n scanner/start.sh
sh -n scanner/test-eicar.sh
bash -n scripts/backup-supabase.sh
node --check scripts/backup-storage.mjs
docker build --pull -f scanner/Dockerfile -t chatp-clamav-scanner:test ./scanner
```

## Revisão de Pull Request

- Descrever problema, solução, riscos e impacto em dados/permissões.
- Relacionar Issues e migrations.
- Informar testes executados e resultados reais; não declarar teste manual que não ocorreu.
- Anexar evidências de UI para alterações visuais.
- Confirmar que segredos e dados reais não foram adicionados.
- Revisar autorização/RLS, Storage, logs e tratamento de erro em mudanças sensíveis.
- Aguardar CI verde e revisão humana antes de merge.
- Não fazer merge nem publicar Production sem autorização explícita.

## Limitações atuais

A CI existente executa auditoria, verificações sintáticas, build Docker do scanner, TypeScript, ESLint e build Next.js. Ela não substitui testes E2E, teste de duas contas, teste de acessibilidade, carga, pentest ou aceite de negócio.
