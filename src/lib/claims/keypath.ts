function notFound(path: string): Error {
  return new Error(`Key path not found: ${path}`);
}

/**
 * Resolves `a.b[2].c` and `rows[model=x,regime=y].field` against parsed JSON.
 * A selector keeps the array element whose fields all equal the given strings
 * (compared as strings); it must match exactly one. The result must be a finite number.
 */
export function readKeyPath(obj: unknown, path: string): number {
  const tokens = path.match(/[^.[\]]+|\[[^\]]*\]/g);
  if (!tokens) throw notFound(path);
  let cur: unknown = obj;
  for (const t of tokens) {
    if (t.startsWith('[')) {
      const inner = t.slice(1, -1);
      if (!Array.isArray(cur)) throw notFound(path);
      if (/^\d+$/.test(inner)) {
        cur = cur[Number(inner)];
        if (cur === undefined) throw notFound(path);
        continue;
      }
      const pairs = inner.split(',').map((p) => {
        const i = p.indexOf('=');
        if (i < 1) throw notFound(path);
        return [p.slice(0, i).trim(), p.slice(i + 1).trim()] as const;
      });
      const hits = cur.filter(
        (el) =>
          el !== null &&
          typeof el === 'object' &&
          pairs.every(([k, v]) => k in el && String((el as Record<string, unknown>)[k]) === v),
      );
      if (hits.length === 0) throw notFound(path);
      if (hits.length > 1) throw new Error(`Key path ambiguous: ${path} matches ${hits.length} rows`);
      cur = hits[0];
    } else {
      if (cur === null || typeof cur !== 'object' || !(t in cur)) throw notFound(path);
      cur = (cur as Record<string, unknown>)[t];
    }
  }
  if (typeof cur !== 'number' || !Number.isFinite(cur)) {
    throw new Error(`Value at ${path} is not a finite number`);
  }
  return cur;
}
