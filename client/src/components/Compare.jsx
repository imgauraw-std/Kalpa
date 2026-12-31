import { useState } from 'react';
import { api } from '../services/api';

export default function Compare({ id, versions }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [diff, setDiff] = useState(null);
  const [error, setError] = useState('');

  async function run() {
    setError('');
    setDiff(null);
    try {
      setDiff(await api(`/records/${id}/compare?from=${from}&to=${to}`));
    } catch (e) {
      setError(e.message);
    }
  }

  const pick = (value, set, label) => (
    <select
      className="input !w-auto min-w-[140px]"
      aria-label={label}
      value={value}
      onChange={(e) => { set(e.target.value); setDiff(null); }}
    >
      <option value="">{label}</option>
      {versions.map((v) => (
        <option key={v._id} value={v._id}>v{v.versionNumber}</option>
      ))}
    </select>
  );

  const show = (v) => JSON.stringify(v);
  const rows = diff && [
    ...diff.added.map((d) => ['Added', d.path, '', show(d.value), 'border-success/25 bg-success/10 text-success']),
    ...diff.removed.map((d) => ['Removed', d.path, show(d.value), '', 'border-danger/25 bg-danger/10 text-danger']),
    ...diff.changed.map((d) => ['Changed', d.path, show(d.from), show(d.to), 'border-accent/25 bg-accent/10 text-accent']),
  ];

  return (
    <section className="panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Compare versions</h2>
        <div className="flex flex-wrap items-center gap-2">
          {pick(from, setFrom, 'From version')}
          <span className="text-xs text-text-muted">→</span>
          {pick(to, setTo, 'To version')}
          <button className="ghost" disabled={!from || !to || from === to} onClick={run}>
            Compare
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {rows && (!rows.length ? (
        <p className="text-sm text-text-muted">No differences between selected versions.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-2/60 text-xs uppercase tracking-wider text-text-muted">
              <tr>
                <th className="px-3 py-2.5 font-medium">Change</th>
                <th className="px-3 py-2.5 font-medium">Field</th>
                <th className="px-3 py-2.5 font-medium">Before</th>
                <th className="px-3 py-2.5 font-medium">After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(([type, path, a, b, tone]) => (
                <tr key={type + path} className="hover:bg-surface-2/40 transition-colors">
                  <td className="px-3 py-2.5">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${tone}`}>
                      {type}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs">{path}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-text-muted">{a || '—'}</td>
                  <td className="px-3 py-2.5 font-mono text-xs">{b || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  );
}
