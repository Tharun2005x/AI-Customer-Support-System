import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard, PlusCircle, Ticket, Workflow as WorkflowIcon, FlaskConical, BarChart3, Coins, ScrollText,
  Sparkles, Search, Sun, Moon, RefreshCw, LogOut, PanelLeftClose, PanelLeftOpen, Bell, Command, Menu, AlertTriangle
} from 'lucide-react';

import { req, extractList } from './api';
import { Avatar, Toasts } from './components/ui';
import { needsReview } from './utils';

import AuthScreen from './pages/AuthScreen';
import Dashboard from './pages/Dashboard';
import CreateTicket from './pages/CreateTicket';
import Tickets, { TicketDrawer } from './pages/Tickets';
import Workflow from './pages/Workflow';
import EvaluationLab from './pages/EvaluationLab';
import Analytics from './pages/Analytics';
import UsageCost from './pages/UsageCost';
import AuditLogs from './pages/AuditLogs';

const NAV = [
  { group: 'Workspace', items: [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Create Ticket', icon: PlusCircle },
    { name: 'Ticket Management', icon: Ticket, badge: 'tickets' }
  ]},
  { group: 'Intelligence', items: [
    { name: 'AI Workflow Monitor', icon: WorkflowIcon },
    { name: 'Evaluation Lab', icon: FlaskConical },
    { name: 'Analytics', icon: BarChart3 }
  ]},
  { group: 'Governance', items: [
    { name: 'AI Usage & Cost', icon: Coins },
    { name: 'Audit Logs', icon: ScrollText }
  ]}
];
const ALL_PAGES = NAV.flatMap(g => g.items);

export default function App() {
  const [page, setPage] = useState('Dashboard');
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({});
  const [logs, setLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [tests, setTests] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  const [theme, setTheme] = useState(() => localStorage.getItem('supportiq_theme') || 'light');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [palette, setPalette] = useState(false);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('supportiq_theme', theme);
  }, [theme]);

  const toast = useCallback((title, text, tone = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, title, text, tone }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200);
  }, []);
  const dismissToast = id => setToasts(t => t.filter(x => x.id !== id));

  // Verify saved session
  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('supportiq_token');
      if (!token) { setAuthChecking(false); return; }
      try {
        const data = await req('/api/auth/me');
        setUser(data.user);
      } catch {
        localStorage.removeItem('supportiq_token');
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    })();
  }, []);

  async function handleLogin(email, password) {
    const data = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    localStorage.setItem('supportiq_token', data.access_token);
    setUser(data.user);
    setPage('Dashboard');
    setError('');
  }

  async function handleRegister(name, email, password) {
    await req('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
    await handleLogin(email, password);
  }

  function handleLogout() {
    localStorage.removeItem('supportiq_token');
    setUser(null); setTickets([]); setStats({}); setLogs([]); setAuditLogs([]);
    setEvaluations([]); setTests(null); setError(''); setPage('Dashboard'); setSelected(null);
  }

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [ticketData, dashboardData] = await Promise.all([req('/api/tickets'), req('/api/dashboard')]);
      setTickets(extractList(ticketData, ['tickets', 'items', 'data']));
      setStats(dashboardData || {});
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    try {
      const data = await req('/api/logs');
      setLogs(Array.isArray(data.models) ? data.models : []);
      setAuditLogs(Array.isArray(data.audit) ? data.audit : []);
      setError('');
    } catch (e) { setError('Could not load logs: ' + e.message); }
  }, []);

  const loadEvaluations = useCallback(async () => {
    try {
      const data = await req('/api/evaluation/results');
      setEvaluations(extractList(data, ['results', 'evaluations', 'items', 'data']));
    } catch (e) { setError('Could not load evaluation history: ' + e.message); }
  }, []);

  useEffect(() => { if (user) refresh(); }, [user, refresh]);

  useEffect(() => {
    if (!user) return;
    if (['AI Usage & Cost', 'Audit Logs', 'AI Workflow Monitor'].includes(page)) loadLogs();
    if (page === 'Evaluation Lab') loadEvaluations();
  }, [page, user, loadLogs, loadEvaluations]);

  async function runTests() {
    setBusy(true); setError('');
    try {
      const data = await req('/api/evaluation/run', { method: 'POST' });
      setTests(data);
      toast('Evaluation finished', `${data.passed ?? '—'} passed · ${data.failed ?? '—'} failed`, data.failed ? 'error' : 'success');
      await loadEvaluations();
    } catch (e) { setError(e.message); toast('Evaluation failed', e.message, 'error'); }
    finally { setBusy(false); }
  }

  const go = useCallback(name => { setPage(name); setError(''); setMobileNav(false); setPalette(false); }, []);

  // Keyboard shortcut: Ctrl/⌘ + K
  useEffect(() => {
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p); }
      if (e.key === 'Escape') setPalette(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const reviewCount = useMemo(() => stats.human_review_required ?? tickets.filter(needsReview).length, [stats, tickets]);

  if (authChecking) {
    return <div className="auth-loading"><span className="spinner lg" /> Checking login session…</div>;
  }

  if (!user) return <><AuthScreen onLogin={handleLogin} onRegister={handleRegister} /></>;

  const openTicket = t => setSelected(t);

  return (
    <div className={`shell ${collapsed ? 'collapsed' : ''} ${mobileNav ? 'mobile-open' : ''}`}>
      <div className="mobile-scrim" onClick={() => setMobileNav(false)} />

      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><Sparkles size={18} /></span>
          <span className="brand-name">SupportIQ</span>
        </div>

        <nav>
          {NAV.map(g => (
            <div className="nav-group" key={g.group}>
              <p className="side-label">{g.group}</p>
              {g.items.map(item => (
                <button key={item.name} className={page === item.name ? 'nav active' : 'nav'} onClick={() => go(item.name)} title={item.name}>
                  <item.icon size={18} />
                  <span className="nav-text">{item.name}</span>
                  {item.badge === 'tickets' && tickets.length > 0 && <em className="nav-badge">{tickets.length}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          {reviewCount > 0 && (
            <button className="review-pill" onClick={() => go('Ticket Management')}>
              <AlertTriangle size={14} /> <span>{reviewCount} awaiting review</span>
            </button>
          )}
          <div className="status-line"><span className="online-dot" /><span className="nav-text">Backend connected</span></div>
          <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} title="Toggle sidebar">
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            <span className="nav-text">Collapse</span>
          </button>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setMobileNav(true)} aria-label="Menu"><Menu size={20} /></button>
          <div className="crumbs">
            <small>WORKSPACE / {page.toUpperCase()}</small>
            <h1>{page}</h1>
          </div>

          <button className="cmd-trigger" onClick={() => setPalette(true)}>
            <Search size={15} /> <span>Search or jump to…</span> <kbd><Command size={11} />K</kbd>
          </button>

          <div className="top-actions">
            <button className="icon-btn" onClick={refresh} title="Refresh data" aria-label="Refresh">
              <RefreshCw size={17} className={loading ? 'spin' : ''} />
            </button>
            <button className="icon-btn" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} title="Toggle theme" aria-label="Toggle theme">
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button className="icon-btn" onClick={() => go('Ticket Management')} title="Notifications" aria-label="Notifications">
              <Bell size={17} />{reviewCount > 0 && <i className="notif-dot" />}
            </button>
            <div className="user-chip">
              <Avatar name={user.name} size={32} />
              <div className="user-meta"><strong>{user.name}</strong><small>{user.role}</small></div>
            </div>
            <button className="icon-btn" onClick={handleLogout} title="Logout" aria-label="Logout"><LogOut size={17} /></button>
          </div>
        </header>

        <main key={page}>
          {error && <div className="alert error" role="alert"><AlertTriangle size={15} /> {error}</div>}

          {page === 'Dashboard' && <Dashboard user={user} tickets={tickets} stats={stats} loading={loading} go={go} openTicket={openTicket} />}
          {page === 'Create Ticket' && <CreateTicket refresh={refresh} toast={toast} setError={setError} />}
          {page === 'Ticket Management' && <Tickets tickets={tickets} go={go} toast={toast} refresh={refresh} selected={selected} setSelected={setSelected} />}
          {page === 'AI Workflow Monitor' && <Workflow tickets={tickets} logs={logs} />}
          {page === 'Evaluation Lab' && <EvaluationLab tests={tests} evaluations={evaluations} busy={busy} runTests={runTests} />}
          {page === 'Analytics' && <Analytics tickets={tickets} stats={stats} />}
          {page === 'AI Usage & Cost' && <UsageCost logs={logs} loadLogs={loadLogs} />}
          {page === 'Audit Logs' && <AuditLogs rows={auditLogs} loadLogs={loadLogs} />}

          <footer>SupportIQ · AI-assisted customer support · Human approval required for consequential actions</footer>
        </main>
      </div>

      {/* Ticket drawer is available on every page (dashboard feed, review queue) */}
      {page !== 'Ticket Management' && (
        <TicketDrawer ticket={selected} onClose={() => setSelected(null)} toast={toast} refresh={refresh} setSelected={setSelected} />
      )}

      {palette && <CommandPalette tickets={tickets} go={go} openTicket={t => { setPalette(false); setSelected(t); }}
        onClose={() => setPalette(false)} toggleTheme={() => { setTheme(theme === 'light' ? 'dark' : 'light'); setPalette(false); }}
        refresh={() => { refresh(); setPalette(false); }} />}

      <Toasts items={toasts} dismiss={dismissToast} />
    </div>
  );
}

function CommandPalette({ tickets, go, openTicket, onClose, toggleTheme, refresh }) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef(null);
  useEffect(() => { input.current?.focus(); }, []);

  const items = useMemo(() => {
    const actions = [
      ...ALL_PAGES.map(p => ({ kind: 'Go to', label: p.name, icon: p.icon, run: () => go(p.name) })),
      { kind: 'Action', label: 'Toggle dark / light theme', icon: Sun, run: toggleTheme },
      { kind: 'Action', label: 'Refresh data', icon: RefreshCw, run: refresh }
    ];
    const term = q.trim().toLowerCase();
    const tix = term
      ? tickets.filter(t => `${t.id} ${t.customer_name} ${t.email} ${t.category}`.toLowerCase().includes(term)).slice(0, 5)
          .map(t => ({ kind: 'Ticket', label: `#${t.id} · ${t.customer_name}`, sub: t.category, icon: Ticket, run: () => openTicket(t) }))
      : [];
    return [...actions.filter(a => !term || a.label.toLowerCase().includes(term)), ...tix];
  }, [q, tickets]); // eslint-disable-line

  useEffect(() => setIdx(0), [q]);

  function onKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(items.length - 1, i + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(0, i - 1)); }
    if (e.key === 'Enter') items[idx]?.run();
  }

  return (
    <div className="palette-scrim" onClick={onClose}>
      <div className="palette" onClick={e => e.stopPropagation()}>
        <div className="palette-input"><Search size={17} />
          <input ref={input} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} placeholder="Type a page, action, or ticket…" />
          <kbd>Esc</kbd>
        </div>
        <ul>
          {items.length === 0 && <li className="palette-empty">No results</li>}
          {items.map((it, i) => (
            <li key={it.kind + it.label} className={i === idx ? 'active' : ''} onMouseEnter={() => setIdx(i)} onClick={it.run}>
              <it.icon size={16} /><span>{it.label}</span>{it.sub && <small>{it.sub}</small>}<em>{it.kind}</em>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
