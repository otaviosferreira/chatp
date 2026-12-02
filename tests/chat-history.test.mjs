// Testes da paginação do histórico de mensagens (Issue #28).
// Executar com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { MESSAGE_PAGE_SIZE, olderThanFilter, prependUnique, takePage } from "../lib/chat/history.ts";

const msg = (id, created_at) => ({ id, created_at });

test("olderThanFilter usa cursor composto com valores entre aspas", () => {
  const filter = olderThanFilter({ created_at: "2026-11-25T02:55:10.123456+00:00", id: "b0c1" });
  assert.equal(
    filter,
    'created_at.lt."2026-11-25T02:55:10.123456+00:00",and(created_at.eq."2026-11-25T02:55:10.123456+00:00",id.lt."b0c1")',
  );
});

test("olderThanFilter rejeita valores que quebrariam o filtro", () => {
  assert.throws(() => olderThanFilter({ created_at: 'x"),id.gt.(', id: "1" }));
});

test("takePage sinaliza próxima página apenas quando a linha extra existe", () => {
  const exactly = Array.from({ length: MESSAGE_PAGE_SIZE }, (_, i) => msg(String(i), "t"));
  assert.equal(takePage(exactly).hasMore, false);

  const plusOne = Array.from({ length: MESSAGE_PAGE_SIZE + 1 }, (_, i) => msg(String(i), "t"));
  const page = takePage(plusOne);
  assert.equal(page.hasMore, true);
  assert.equal(page.rows.length, MESSAGE_PAGE_SIZE);
});

test("takePage devolve ordem cronológica e descarta a linha extra mais antiga", () => {
  const desc = [msg("c", "3"), msg("b", "2"), msg("a", "1")];
  const page = takePage(desc, 2);
  assert.deepEqual(page.rows.map((m) => m.id), ["b", "c"]);
  assert.equal(page.hasMore, true);
});

test("takePage aceita resultado nulo", () => {
  assert.deepEqual(takePage(null), { rows: [], hasMore: false });
});

test("prependUnique não duplica mensagens já carregadas", () => {
  const current = [msg("b", "2"), msg("c", "3")];
  const older = [msg("a", "1"), msg("b", "2")];
  assert.deepEqual(prependUnique(current, older).map((m) => m.id), ["a", "b", "c"]);
});

test("paginação completa percorre o histórico sem duplicatas nem lacunas", () => {
  // 120 mensagens, várias com o mesmo created_at, simulando a consulta do banco.
  const all = Array.from({ length: 120 }, (_, i) => msg(`id-${String(i).padStart(3, "0")}`, `2026-01-01T00:00:${String(Math.floor(i / 7)).padStart(2, "0")}Z`));
  const query = (cursor) => all
    .filter((m) => !cursor || m.created_at < cursor.created_at || (m.created_at === cursor.created_at && m.id < cursor.id))
    .sort((x, y) => (y.created_at.localeCompare(x.created_at) || y.id.localeCompare(x.id)))
    .slice(0, MESSAGE_PAGE_SIZE + 1);

  let { rows: loaded, hasMore } = takePage(query(null));
  let pages = 1;
  while (hasMore) {
    const next = takePage(query(loaded[0]));
    loaded = prependUnique(loaded, next.rows);
    hasMore = next.hasMore;
    pages += 1;
  }
  assert.equal(pages, 3);
  assert.deepEqual(loaded.map((m) => m.id), all.map((m) => m.id));
});
