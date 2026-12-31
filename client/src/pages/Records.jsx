import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFetch, Status } from '../components/ui';
import RecordForm from '../components/RecordForm';
import { api } from '../services/api';

export default function Records() {
  const { data, error } = useFetch('/records?limit=100');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const go = useNavigate();
  const create = async body => go(`/records/${(await api('/records', { method: 'POST', body }))._id}`);

  const filtered = data ? data.filter(r => r.name.toLowerCase().includes(q.toLowerCase())) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Records</h1>
        <button className={adding ? 'ghost' : 'btn'} onClick={() => setAdding(!adding)}>
          {adding ? 'Cancel' : '+ New record'}
        </button>
      </div>

      <div className="relative">
        <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          className="input !pl-9"
          placeholder="Search records by name…"
          aria-label="Search records"
          value={q}
          onChange={e => setQ(e.target.value)}
        />
      </div>

      {adding && <RecordForm label="Create record" onSave={create} />}

      {!data ? (
        <Status error={error} />
      ) : filtered.length ? (
        <div className="grid gap-2.5">
          {filtered.map(r => (
            <Link
              key={r._id}
              to={`/records/${r._id}`}
              className="panel group flex items-center justify-between !py-3.5 hover:border-accent/50"
            >
              <span className="font-medium transition-colors group-hover:text-accent">{r.name}</span>
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-text-muted">
                  v{r.currentVersionNumber}
                </span>
                <span className="text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent">→</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="panel text-center text-sm text-text-muted">
          {data.length ? 'No matching records found.' : 'No records yet. Create one to start its history.'}
        </div>
      )}
    </div>
  );
}
