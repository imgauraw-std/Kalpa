import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, NavLink, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, KalpaLogo, ThemeToggle } from './context/ThemeContext';
import { Status } from './components/ui';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Records from './pages/Records';
import RecordDetails from './pages/RecordDetails';
import Audit from './pages/Audit';
import './index.css';

function Layout() {
  const { user, loading, logout } = useAuth();
  if (loading) return <div className="mx-auto max-w-4xl p-6"><Status /></div>;
  if (!user) return <Navigate to="/login" replace />;

  const link = ({ isActive }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-accent/10 text-accent'
        : 'text-text-muted hover:bg-surface-2 hover:text-text'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-bg/90 backdrop-blur-sm">
        <nav className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <NavLink to="/" className="mr-auto rounded-lg focus-visible:outline-offset-4">
            <KalpaLogo size={26} textClassName="text-lg font-bold" />
          </NavLink>
          <div className="flex items-center gap-1">
            <NavLink to="/" end className={link}>Dashboard</NavLink>
            <NavLink to="/records" className={link}>Records</NavLink>
            <NavLink to="/audit" className={link}>Audit</NavLink>
          </div>
          <div className="ml-2 flex items-center gap-2 border-l border-border pl-3">
            <ThemeToggle />
            <button className="ghost" onClick={logout}>Log out</button>
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-border py-4 text-center text-xs text-text-muted">
        Kalpa — Database versioning and rollback platform
      </footer>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="records" element={<Records />} />
              <Route path="records/:id" element={<RecordDetails />} />
              <Route path="audit" element={<Audit />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>
);
