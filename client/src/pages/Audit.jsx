import { useState } from "react";
import { Link } from "react-router-dom";
import { useFetch, Status, Op, date } from "../components/ui";

export default function Audit() {
  const { data, error } = useFetch("/audit-logs?limit=100");
  const [action, setAction] = useState("");
  if (!data) return <Status error={error} />;
  const list = data.filter((l) => !action || l.action === action);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Audit log</h1>
        <select
          className="input !w-auto min-w-[150px]"
          aria-label="Filter by action"
          value={action}
          onChange={(e) => setAction(e.target.value)}
        >
          <option value="">All actions</option>
          {["CREATE", "UPDATE", "ROLLBACK", "DELETE"].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>

      {list.length ? (
        <div className="panel divide-y divide-border !p-0">
          {list.map((l) => {
            const recordId = l.recordId?._id || l.recordId;
            return (
              <div
                key={l._id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm hover:bg-surface-2/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Op op={l.action} />
                  {recordId && (
                    <Link className="font-medium text-accent hover:underline" to={`/records/${recordId}`}>
                      Record {l.recordId?.name || String(recordId).slice(-6)}
                    </Link>
                  )}
                </div>
                <span className="text-xs text-text-muted">{date(l.createdAt)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="panel text-center text-sm text-text-muted">No activity to show.</div>
      )}
    </div>
  );
}
