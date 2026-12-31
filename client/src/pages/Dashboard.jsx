import { Link } from 'react-router-dom';
import { useFetch, Status, Op, date } from '../components/ui';

export default function Dashboard() {
  const records = useFetch('/records?limit=100');
  const logs = useFetch('/audit-logs?limit=100');
  if (!records.data || !logs.data) return <Status error={records.error || logs.error} />;

  const stats = [
    ['Records', records.data.length, 'Active tracked records'],
    ['Versions', records.data.reduce((n, r) => n + r.currentVersionNumber, 0), 'Total snapshots saved'],
    ['Rollbacks', logs.data.filter(l => l.action === 'ROLLBACK').length, 'Restores without history loss'],
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([k, v, hint]) => (
          <div key={k} className="panel space-y-1 hover:border-text-muted/35">
            <p className="text-xs font-medium uppercase tracking-wider text-text-muted">{k}</p>
            <p className="text-3xl font-bold tracking-tight">{v}</p>
            <p className="text-xs text-text-muted">{hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent records</h2>
            <Link to="/records" className="text-xs font-medium text-accent hover:underline">View all</Link>
          </div>
          {records.data.length ? (
            <div className="divide-y divide-border">
              {records.data.slice(0, 5).map(r => (
                <Link
                  key={r._id}
                  to={`/records/${r._id}`}
                  className="flex items-center justify-between py-2.5 text-sm transition-colors hover:text-accent"
                >
                  <span className="font-medium truncate pr-3">{r.name}</span>
                  <span className="shrink-0 rounded-md border border-border bg-surface-2 px-2 py-0.5 text-xs font-medium text-text-muted">
                    v{r.currentVersionNumber}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-2 text-sm text-text-muted">
              No records yet.{' '}
              <Link to="/records" className="font-medium text-accent hover:underline">Create your first record</Link>
            </p>
          )}
        </section>

        <section className="panel space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent activity</h2>
            <Link to="/audit" className="text-xs font-medium text-accent hover:underline">Audit log</Link>
          </div>
          {logs.data.length ? (
            <div className="divide-y divide-border">
              {logs.data.slice(0, 5).map(l => (
                <div key={l._id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <Op op={l.action} />
                  <span className="text-xs text-text-muted">{date(l.createdAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-2 text-sm text-text-muted">No activity recorded yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
