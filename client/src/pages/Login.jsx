import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { KalpaLogo, ThemeToggle } from '../context/ThemeContext';

export default function Login() {
  const { user, signIn } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const register = mode === 'register';

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(mode, form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const field = (key, label, type, placeholder, extra) => (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium uppercase tracking-wider text-text-muted">{label}</span>
      <input
        className="input"
        type={type}
        placeholder={placeholder}
        required
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...extra}
      />
    </label>
  );

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="inline-flex justify-center">
            <KalpaLogo size={36} textClassName="text-3xl font-bold" />
          </h1>
          <p className="text-sm text-text-muted">
            Every change has a history. Every mistake has a way back.
          </p>
        </div>

        <div className="panel-elevated space-y-5">
          <div className="grid grid-cols-2 rounded-lg border border-border bg-surface-2 p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={!register}
              onClick={() => switchMode('login')}
              className={`rounded-md py-1.5 text-sm font-medium transition-all duration-150 cursor-pointer ${
                !register
                  ? 'bg-surface text-text shadow-xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={register}
              onClick={() => switchMode('register')}
              className={`rounded-md py-1.5 text-sm font-medium transition-all duration-150 cursor-pointer ${
                register
                  ? 'bg-surface text-text shadow-xs'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {register && field('name', 'Name', 'text', 'Your full name')}
            {field('email', 'Email', 'email', 'you@example.com')}
            {field('password', 'Password', 'password', register ? 'At least 8 characters' : '••••••••', {
              minLength: register ? 8 : undefined,
            })}

            {error && (
              <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </p>
            )}

            <button className="btn w-full py-2.5" disabled={busy}>
              {busy ? (register ? 'Creating account…' : 'Logging in…') : register ? 'Create account' : 'Log in'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted">
          Kalpa — Database versioning and rollback platform
        </p>
      </main>
    </div>
  );
}
