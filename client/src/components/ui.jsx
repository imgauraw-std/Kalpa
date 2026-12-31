import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

export function useFetch(path) {
  const [state, set] = useState({ data: null, error: '' });
  const reload = useCallback(() =>
    api(path).then(data => set({ data, error: '' })).catch(e => set({ data: null, error: e.message })), [path]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}

export const Status = ({ error }) =>
  error ? (
    <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
      {error}
    </p>
  ) : (
    <div className="flex items-center gap-2 py-8 text-sm text-text-muted">
      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent" />
      <span>Loading…</span>
    </div>
  );

const tones = {
  CREATE: 'border-success/25 bg-success/10 text-success',
  UPDATE: 'border-accent/25 bg-accent/10 text-accent',
  ROLLBACK: 'border-restore/25 bg-restore/10 text-restore',
  DELETE: 'border-danger/25 bg-danger/10 text-danger',
};

export const Op = ({ op }) => (
  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tracking-wide ${tones[op] || 'border-border bg-surface-2 text-text-muted'}`}>
    {op}
  </span>
);

export const date = d => new Date(d).toLocaleString();

export const Json = ({ value }) => (
  <pre className="overflow-x-auto rounded-xl border border-border bg-surface-2/60 p-4 font-mono text-xs leading-relaxed text-text">
    {JSON.stringify(value, null, 2)}
  </pre>
);
