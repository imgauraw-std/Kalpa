import { useState } from 'react';

export default function RecordForm({ initial, label, onSave }) {
  const [name, setName] = useState(initial?.name || '');
  const [text, setText] = useState(JSON.stringify(initial?.data || { status: 'In Progress', priority: 'High' }, null, 2));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    let data;
    try { data = JSON.parse(text); } catch { return setError('Data is not valid JSON.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return setError('Data must be a JSON object.');
    setBusy(true);
    setError('');
    try { await onSave({ name: name.trim(), data }); } catch (err) { setError(err.message); }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="panel space-y-4">
      <label className="block space-y-1.5">
        <span className="block text-xs font-medium uppercase tracking-wider text-text-muted">Record Name</span>
        <input className="input" required maxLength={100} placeholder="e.g. Employee Compensation" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block space-y-1.5">
        <span className="block text-xs font-medium uppercase tracking-wider text-text-muted">Data (JSON)</span>
        <textarea className="input font-mono text-xs leading-relaxed" rows={7} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : label}</button>
      </div>
    </form>
  );
}
