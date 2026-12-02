// Paginação do histórico de mensagens (Issue #28).
//
// O histórico é paginado por cursor composto (created_at, id), do mais novo
// para o mais antigo. Usar o par (created_at, id) garante ordenação estável
// mesmo quando duas mensagens têm o mesmo created_at, evitando duplicatas ou
// mensagens puladas entre páginas. A autorização de cada página continua a
// cargo do RLS da tabela `messages`.

export const MESSAGE_PAGE_SIZE = 50;

export type HistoryCursor = {
  created_at: string;
  id: string;
};

/**
 * Filtro PostgREST (para `.or()`) que seleciona mensagens estritamente mais
 * antigas que o cursor: created_at < c OU (created_at = c E id < cursor.id).
 * Os valores vão entre aspas duplas para que caracteres do timestamp
 * (`+`, `:`, `.`) não sejam interpretados pela sintaxe de filtros.
 */
export function olderThanFilter(cursor: HistoryCursor): string {
  const createdAt = quote(cursor.created_at);
  const id = quote(cursor.id);
  return `created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})`;
}

/**
 * As consultas pedem `pageSize + 1` linhas. Se a linha extra vier, existe
 * outra página. Isso evita mostrar "Carregar mensagens anteriores" quando o
 * total é múltiplo exato do tamanho da página.
 * `rows` deve chegar em ordem decrescente (mais nova primeiro); o retorno
 * vem em ordem cronológica (mais antiga primeiro), pronto para exibição.
 */
export function takePage<T>(rows: readonly T[] | null | undefined, pageSize = MESSAGE_PAGE_SIZE): {
  rows: T[];
  hasMore: boolean;
} {
  const list = rows ?? [];
  const hasMore = list.length > pageSize;
  return { rows: list.slice(0, pageSize).reverse(), hasMore };
}

/** Insere a página mais antiga antes das mensagens atuais, sem duplicar ids. */
export function prependUnique<T extends { id: string }>(current: readonly T[], older: readonly T[]): T[] {
  const existing = new Set(current.map((item) => item.id));
  return [...older.filter((item) => !existing.has(item.id)), ...current];
}

function quote(value: string): string {
  if (/["\\]/.test(value)) {
    throw new Error("Valor de cursor inválido.");
  }
  return `"${value}"`;
}
