// Testes das validações de autenticação (Issue #20).
// Executar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_EMAIL_LENGTH, isValidEmail, normalizeEmail, resolveSiteUrl } from "../lib/auth/validation.ts";

test("normalizeEmail remove espaços e usa minúsculas", () => {
  assert.equal(normalizeEmail("  Ana.Silva@Calunga.COM.br "), "ana.silva@calunga.com.br");
  assert.equal(normalizeEmail(null), "");
  assert.equal(normalizeEmail(undefined), "");
});

test("isValidEmail aceita formatos válidos", () => {
  for (const email of ["ana@calunga.com.br", "a.b+tag@empresa.io"]) {
    assert.equal(isValidEmail(email), true, email);
  }
});

test("isValidEmail rejeita formatos inválidos", () => {
  for (const email of ["", "ana", "ana@", "@calunga.com", "ana@calunga", "ana silva@calunga.com", "ana@@calunga.com"]) {
    assert.equal(isValidEmail(email), false, email);
  }
});

test("limite de tamanho de e-mail segue a RFC 5321", () => {
  assert.equal(MAX_EMAIL_LENGTH, 254);
});

test("resolveSiteUrl prefere a URL da branch em Preview", () => {
  assert.equal(
    resolveSiteUrl({ VERCEL_ENV: "preview", VERCEL_URL: "chatp-abc.vercel.app", VERCEL_BRANCH_URL: "chatp-git-feat.vercel.app" }),
    "https://chatp-git-feat.vercel.app",
  );
});

test("resolveSiteUrl usa o domínio de produção em produção", () => {
  assert.equal(
    resolveSiteUrl({ VERCEL_ENV: "production", VERCEL_URL: "chatp-abc.vercel.app", VERCEL_BRANCH_URL: "x.vercel.app", VERCEL_PROJECT_PRODUCTION_URL: "chatp.calunga.com.br" }),
    "https://chatp.calunga.com.br",
  );
});

test("resolveSiteUrl não duplica o protocolo", () => {
  assert.equal(resolveSiteUrl({ VERCEL_URL: "https://chatp.vercel.app" }), "https://chatp.vercel.app");
});

test("resolveSiteUrl aceita NEXT_PUBLIC_SITE_URL somente com HTTPS", () => {
  assert.equal(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://chatp.exemplo.com/" }), "https://chatp.exemplo.com");
  assert.equal(resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://chatp.exemplo.com" }), null);
});

test("resolveSiteUrl usa localhost apenas em desenvolvimento", () => {
  assert.equal(resolveSiteUrl({ NODE_ENV: "development" }), "http://localhost:3000");
  assert.equal(resolveSiteUrl({ NODE_ENV: "production" }), null);
});
