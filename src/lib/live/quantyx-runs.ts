// The daily workflow's success rate over its last 30 runs, from the public Actions API.
// Fetched at build time with a timeout; on any failure the strip simply omits the rate.
export interface Run {
  status: string;
  conclusion: string | null;
}
export interface RunSuccess {
  success: number;
  total: number;
}

export const RUN_WINDOW = 30;
const URL_RUNS = `https://api.github.com/repos/yugvyas/quantyx/actions/workflows/daily.yml/runs?per_page=${RUN_WINDOW}`;

export function runSuccess(runs: Run[]): RunSuccess | null {
  const done = runs.filter((r) => r.status === 'completed');
  if (done.length === 0) return null;
  return { success: done.filter((r) => r.conclusion === 'success').length, total: done.length };
}

let memo: Promise<RunSuccess | null> | undefined;

export function fetchRunSuccess(fetcher: typeof fetch = fetch, timeoutMs = 8000): Promise<RunSuccess | null> {
  const go = async () => {
    try {
      const headers: Record<string, string> = { Accept: 'application/vnd.github+json' };
      if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      const r = await fetcher(URL_RUNS, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const body = (await r.json()) as { workflow_runs?: Run[] };
      return runSuccess(Array.isArray(body.workflow_runs) ? body.workflow_runs : []);
    } catch (e) {
      console.warn(`[quantyx] run history unavailable (${(e as Error).message}); omitting the success rate`);
      return null;
    }
  };
  if (fetcher !== fetch) return go();
  memo ??= go();
  return memo;
}
