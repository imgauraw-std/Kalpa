import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFetch, Status, Op, Json, date } from '../components/ui';
import RecordForm from '../components/RecordForm';
import Compare from '../components/Compare';
import RollbackDialog from '../components/RollbackDialog';
import { api } from '../services/api';

export default function RecordDetails() {
  const { id } = useParams();
  const go = useNavigate();
  const record = useFetch(`/records/${id}`);
  const versions = useFetch(`/records/${id}/versions?limit=100`);
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState(null);
  const [notice, setNotice] = useState('');
  const r = record.data;
  if (!r || !versions.data) return <Status error={record.error || versions.error} />;

  // Sends the version we saw, so the backend can reject stale writes with 409
  async function mutate(path, method, body, message) {
    try {
      await api(path, { method, body: { ...body, expectedVersionNumber: r.currentVersionNumber } });
    } catch (e) {
      if (e.status !== 409) throw e;
      await Promise.all([record.reload(), versions.reload()]);
      throw new Error('This record changed elsewhere. Review the latest version and try again.');
    }
    if (method !== 'DELETE') await Promise.all([record.reload(), versions.reload()]);
    setNotice(message);
  }

  async function remove() {
    if (!window.confirm(`Delete "${r.name}"? Its history is kept.`)) return;
    try { await mutate(`/records/${id}`, 'DELETE', {}, ''); go('/records'); }
    catch (e) { setNotice(e.message); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto flex items-center gap-2.5">
          <h1 className="text-2xl font-bold">{r.name}</h1>
          <span className="rounded-md border border-accent/30 bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
            v{r.currentVersionNumber}
          </span>
        </div>
        <button className="ghost" onClick={() => setEditing(!editing)}>{editing ? 'Cancel edit' : 'Edit'}</button>
        <button className="ghost border-danger/30 text-danger hover:bg-danger/10" onClick={remove}>Delete</button>
      </div>

      {notice && (
        <p role="status" className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
          {notice}
        </p>
      )}

      {editing ? (
        <RecordForm
          key={r.currentVersionNumber}
          initial={r}
          label="Save changes"
          onSave={async body => { await mutate(`/records/${id}`, 'PATCH', body, 'Changes saved.'); setEditing(false); }}
        />
      ) : (
        <Json value={r.data} />
      )}

      <Compare id={id} versions={versions.data} />

      <section className="panel space-y-4">
        <h2 className="text-lg font-semibold">Version history</h2>
        <ol className="ml-2 border-l-2 border-border">
          {[...versions.data].sort((a, b) => b.versionNumber - a.versionNumber).map(v => {
            const isCurrent = v.versionNumber === r.currentVersionNumber;
            return (
              <li key={v._id} className="relative pb-6 pl-6 last:pb-0">
                <span
                  className={`absolute -left-[7px] top-1.5 size-3 rounded-full ring-4 ring-surface ${
                    isCurrent ? 'bg-accent' : 'bg-border'
                  }`}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">v{v.versionNumber}</span>
                  <Op op={v.operation} />
                  {isCurrent && (
                    <span className="rounded bg-accent/10 px-1.5 py-0.5 text-[11px] font-medium text-accent">
                      Current
                    </span>
                  )}
                  <span className="text-xs text-text-muted">
                    {date(v.createdAt)} · {v.createdBy?.name || 'you'}
                  </span>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer select-none text-xs font-medium text-text-muted hover:text-text">
                    View snapshot
                  </summary>
                  <div className="mt-2">
                    <Json value={v.snapshot} />
                  </div>
                </details>
                {!isCurrent && (
                  <button
                    className="ghost mt-2.5 border-restore/35 text-xs font-semibold text-restore hover:bg-restore/10"
                    onClick={() => setTarget(v)}
                  >
                    Restore v{v.versionNumber}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {target && (
        <RollbackDialog
          version={target}
          next={r.currentVersionNumber + 1}
          onClose={() => setTarget(null)}
          onConfirm={() => mutate(`/records/${id}/rollback/${target._id}`, 'POST', {}, `Restored v${target.versionNumber} as a new version.`)}
        />
      )}
    </div>
  );
}
