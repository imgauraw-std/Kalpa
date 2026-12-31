import { useEffect, useRef, useState } from 'react';
import { Json } from './ui';

export default function RollbackDialog({ version, next, onConfirm, onClose }) {
  const ref = useRef();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(30rem,92vw)] space-y-4 rounded-2xl border border-border bg-surface p-6 text-text shadow-xl backdrop:bg-black/60 backdrop:backdrop-blur-xs"
    >
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">Restore v{version.versionNumber}?</h2>
        <p className="text-sm text-text-muted">
          This saves the snapshot below as <span className="font-semibold text-text">v{next}</span>. No history is deleted.
        </p>
      </div>
      <Json value={version.snapshot} />
      {error && (
        <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <button className="ghost" onClick={onClose}>Cancel</button>
        <button className="btn-restore" disabled={busy} onClick={confirm}>
          {busy ? 'Restoring…' : 'Restore version'}
        </button>
      </div>
    </dialog>
  );
}
