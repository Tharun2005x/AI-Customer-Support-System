
import React, { useEffect, useMemo, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const MAX_COMPLAINT_TOKENS = 70;

// Approximate token count: 1 token is roughly 4 characters.
// This is an estimate, not the provider's exact tokenizer.
function countTokens(value) {
  const text = String(value || '');
  return text.length === 0 ? 0 : Math.ceil(text.length / 4);
}

// Common API request function.
// Automatically attaches the logged-in user's JWT token.
async function req(path, opts = {}) {
  const token = localStorage.getItem('supportiq_token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers
  };

  const r = await fetch(API + path, {
    ...opts,
    headers
  });

  let d = {};

  try {
    d = await r.json();
  } catch {
    d = {};
  }

  if (!r.ok) {
    const detail = typeof d.detail === 'string'
      ? d.detail
      : Array.isArray(d.detail)
        ? d.detail.map(x => x.msg || JSON.stringify(x)).join(', ')
        : 'Request failed';

    const error = new Error(detail);
    error.status = r.status;
    throw error;
  }

  return d;
}

const nav = [
  { name: 'Dashboard', icon: '▦' },
  { name: 'Create Ticket', icon: '＋' },
  { name: 'Ticket Management', icon: '▤' },
  { name: 'AI Workflow Monitor', icon: '◇' },
  { name: 'Evaluation Lab', icon: '⚗' },
  { name: 'Analytics', icon: '▥' },
  { name: 'AI Usage & Cost', icon: '◈' },
  { name: 'Audit Logs', icon: '≡' }
];

function extractList(data, keys = []) {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
}

export default function App() {
  const [page, setPage] = useState('Dashboard');

  // Authentication state
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({});
  const [logs, setLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [result, setResult] = useState(null);
  const [tests, setTests] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [form, setForm] = useState({
    customer_name: '',
    email: '',
    order_id: '',
    complaint: '',
    selected_model: 'Auto'
  });

  // Live complaint token counter.
  const complaintTokenCount = countTokens(form.complaint);

  const tokenLimitExceeded =
    complaintTokenCount > MAX_COMPLAINT_TOKENS;

  // Check whether a saved login session is still valid.
  useEffect(() => {
    async function verifySession() {
      const token = localStorage.getItem('supportiq_token');

      if (!token) {
        setAuthChecking(false);
        return;
      }

      try {
        const data = await req('/api/auth/me');
        setUser(data.user);
      } catch {
        localStorage.removeItem('supportiq_token');
        setUser(null);
      } finally {
        setAuthChecking(false);
      }
    }

    verifySession();
  }, []);

  // Login
  async function handleLogin(email, password) {
    const data = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    localStorage.setItem('supportiq_token', data.access_token);

    setUser(data.user);
    setPage('Dashboard');
    setError('');
  }

  // Registration followed by automatic login.
  async function handleRegister(name, email, password) {
    await req('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });

    await handleLogin(email, password);
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem('supportiq_token');

    setUser(null);
    setTickets([]);
    setStats({});
    setLogs([]);
    setAuditLogs([]);
    setEvaluations([]);
    setResult(null);
    setTests(null);
    setError('');
    setPage('Dashboard');
  }

  async function refresh() {
    try {
      const [ticketData, dashboardData] = await Promise.all([
        req('/api/tickets'),
        req('/api/dashboard')
      ]);

      setTickets(
        extractList(ticketData, ['tickets', 'items', 'data'])
      );

      setStats(dashboardData || {});
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  // The backend returns two separate arrays: models and audit.
  async function loadLogs() {
    try {
      const data = await req('/api/logs');

      setLogs(Array.isArray(data.models) ? data.models : []);
      setAuditLogs(Array.isArray(data.audit) ? data.audit : []);

      setError('');
    } catch (e) {
      setError('Could not load logs: ' + e.message);
    }
  }

  async function loadEvaluations() {
    try {
      const data = await req('/api/evaluation/results');

      setEvaluations(
        extractList(data, ['results', 'evaluations', 'items', 'data'])
      );
    } catch (e) {
      setError('Could not load evaluation history: ' + e.message);
    }
  }

  // Load dashboard data after successful login.
  useEffect(() => {
    if (user) {
      refresh();
    }
  }, [user]);

  // Load page-specific information.
  useEffect(() => {
    if (!user) return;

    if (page === 'AI Usage & Cost' || page === 'Audit Logs') {
      loadLogs();
    }

    if (page === 'Evaluation Lab') {
      loadEvaluations();
    }
  }, [page, user]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setResult(null);

    const inputTokenCount = countTokens(form.complaint);

    // Frontend token-limit validation.
    if (inputTokenCount > MAX_COMPLAINT_TOKENS) {
      setError(
        `Complaint exceeds the ${MAX_COMPLAINT_TOKENS}-token limit. ` +
        `Your complaint contains approximately ${inputTokenCount} tokens. ` +
        'Please shorten it.'
      );
      return;
    }

    setBusy(true);

    try {
      const requestBody = {
        ...form,
        max_input_tokens: 8000,
        max_output_tokens: 1000
      };

      const data = await req('/api/tickets', {
        method: 'POST',
        body: JSON.stringify(requestBody)
      });

      setResult({
        ...data,
        frontend_usage: {
          selected_model: form.selected_model,
          complaint_tokens: inputTokenCount,
          max_complaint_tokens: MAX_COMPLAINT_TOKENS
        }
      });

      setForm({
        customer_name: '',
        email: '',
        order_id: '',
        complaint: '',
        selected_model: 'Auto'
      });

      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function runTests() {
    setBusy(true);
    setError('');

    try {
      const data = await req('/api/evaluation/run', {
        method: 'POST'
      });

      setTests(data);
      await loadEvaluations();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      const term = search.toLowerCase();

      const matchesSearch =
        !term ||
        String(t.id || '').includes(term) ||
        (t.customer_name || '').toLowerCase().includes(term) ||
        (t.email || '').toLowerCase().includes(term) ||
        (t.category || '').toLowerCase().includes(term);

      const matchesPriority =
        priorityFilter === 'All' || t.priority === priorityFilter;

      const matchesStatus =
        statusFilter === 'All' || t.status === statusFilter;

      return matchesSearch && matchesPriority && matchesStatus;
    });
  }, [tickets, search, priorityFilter, statusFilter]);

  const high = stats.high_priority ??
    tickets.filter(t => t.priority === 'High').length;

  const total = stats.total ?? tickets.length;

  const open = stats.by_status?.Open ??
    tickets.filter(t => t.status === 'Open').length;

  const resolved = stats.by_status?.Resolved ??
    tickets.filter(t => t.status === 'Resolved').length;

  const priorities = ['High', 'Medium', 'Low'];

  const priorityCounts = priorities.map(p => ({
    name: p,
    count: tickets.filter(t => t.priority === p).length
  }));

  const maxPriority = Math.max(
    1,
    ...priorityCounts.map(x => x.count)
  );

  const verificationCount = tickets.filter(
    t => t.verified === 1 || t.verified === true
  ).length;

  function changePage(name) {
    setPage(name);
    setError('');
  }

  // Show loading screen while checking saved session.
  if (authChecking) {
    return (
      <div className="auth-loading">
        Checking login session...
      </div>
    );
  }

  // Show login/register screen when user is not logged in.
  if (!user) {
    return (
      <AuthScreen
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <span>✦</span> SupportIQ
        </div>

        <p className="side-label">AI CUSTOMER OPERATIONS</p>

        <div className="nav-list">
          {nav.map(item => (
            <button
              key={item.name}
              className={page === item.name ? 'nav active' : 'nav'}
              onClick={() => changePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
            </button>
          ))}
        </div>

        <div className="sidefoot">
          <span className="online-dot" /> Backend workspace
          <br />
          Generative AI Foundations · CA4
        </div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <small>WORKSPACE / {page.toUpperCase()}</small>
            <h1>{page}</h1>
          </div>

          <div className="top-actions">
            <span className="system-pill">
              <span className="online-dot" /> System connected
            </span>

            <span className="user-info">
              {user.name} ({user.role})
            </span>

            <button
              className="secondary"
              onClick={handleLogout}
            >
              Logout
            </button>

            <button
              className="refresh-btn"
              onClick={refresh}
              title="Refresh data"
            >
              ↻
            </button>
          </div>
        </header>

        {error && (
          <div className="error" role="alert">
            ⚠ {error}
          </div>
        )}

        {page === 'Dashboard' && (
          <>
            <section className="welcome-panel">
              <div>
                <span className="eyebrow">
                  CUSTOMER SUPPORT INTELLIGENCE
                </span>

                <h2>Good to see you, {user.name}.</h2>

                <p>
                  Monitor customer issues, AI-powered ticket analysis
                  and support operations from one workspace.
                </p>

                <button
                  className="primary"
                  onClick={() => changePage('Create Ticket')}
                >
                  ＋ Create new ticket
                </button>
              </div>

              <div className="welcome-art">✦</div>
            </section>

            <section className="stats">
              <StatCard label="Total tickets" value={total} icon="▤" tone="blue" />
              <StatCard label="High priority" value={high} icon="⚑" tone="red" />
              <StatCard label="Open tickets" value={open} icon="◷" tone="amber" />
              <StatCard label="Resolved tickets" value={resolved} icon="✓" tone="green" />
            </section>

            <div className="content-grid">
              <section className="panel">
                <div className="panelhead">
                  <div>
                    <h3>Recent tickets</h3>
                    <p className="muted">Latest customer support activity</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => changePage('Ticket Management')}
                  >
                    View all →
                  </button>
                </div>

                <TicketTable tickets={tickets.slice(0, 6)} />
              </section>

              <section className="panel">
                <div className="panelhead">
                  <div>
                    <h3>Priority overview</h3>
                    <p className="muted">Ticket distribution</p>
                  </div>
                </div>

                <PriorityBars
                  counts={priorityCounts}
                  max={maxPriority}
                />

                <div className="mini-note">
                  Based on currently loaded tickets
                </div>
              </section>
            </div>
          </>
        )}

        {page === 'Create Ticket' && (
          <section className="panel formpanel">
            <div className="panelhead">
              <div>
                <h3>Submit a customer complaint</h3>
                <p className="muted">
                  AI will classify, prioritise and draft a suggested response.
                </p>
              </div>

              <span className="tag-blue">AI powered</span>
            </div>

            <form onSubmit={submit}>
              <div className="form-grid">
                <label>
                  Customer name
                  <input
                    required
                    minLength="2"
                    placeholder="Enter customer name"
                    value={form.customer_name}
                    onChange={e =>
                      setForm({ ...form, customer_name: e.target.value })
                    }
                  />
                </label>

                <label>
                  Email address
                  <input
                    type="email"
                    required
                    placeholder="customer@example.com"
                    value={form.email}
                    onChange={e =>
                      setForm({ ...form, email: e.target.value })
                    }
                  />
                </label>

                <label className="full-width">
                  Order ID <span className="optional">(optional)</span>
                  <input
                    placeholder="e.g. ORD-2026-1001"
                    value={form.order_id}
                    onChange={e =>
                      setForm({ ...form, order_id: e.target.value })
                    }
                  />
                </label>

                <label className="full-width">
                  Complaint description

                  <textarea
                    required
                    minLength="10"
                    rows="6"
                    placeholder="Describe the customer's issue..."
                    value={form.complaint}
                    onChange={e =>
                      setForm({ ...form, complaint: e.target.value })
                    }
                    aria-invalid={tokenLimitExceeded}
                  />

                  <div
                    style={{
                      marginTop: '9px',
                      fontWeight: 600,
                      fontSize: '14px',
                      color: tokenLimitExceeded ? '#dc2626' : '#475569'
                    }}
                  >
                    Tokens used: {complaintTokenCount} / {MAX_COMPLAINT_TOKENS}
                  </div>

                  <div
                    style={{
                      height: '7px',
                      background: '#e8edf3',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      marginTop: '7px'
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(
                          100,
                          (complaintTokenCount / MAX_COMPLAINT_TOKENS) * 100
                        )}%`,
                        background: tokenLimitExceeded ? '#dc2626' : '#2563eb',
                        transition: 'width 0.15s ease'
                      }}
                    />
                  </div>

                  <small
                    style={{
                      display: 'block',
                      marginTop: '6px',
                      color: '#64748b'
                    }}
                  >
                    Approximate token count. Maximum allowed: 70 tokens.
                  </small>

                  {tokenLimitExceeded && (
                    <div
                      className="error token-error"
                      role="alert"
                      style={{ marginTop: '10px' }}
                    >
                      Complaint is too long. You entered approximately{' '}
                      {complaintTokenCount} tokens.
                      The maximum allowed is {MAX_COMPLAINT_TOKENS} tokens.
                      Please shorten your complaint.
                    </div>
                  )}
                </label>

                <label>
                  AI Model
                  <select
                    value={form.selected_model}
                    onChange={e =>
                      setForm({ ...form, selected_model: e.target.value })
                    }
                  >
                    <option value="Auto">
                      Auto (automatic provider selection)
                    </option>
                    <option value="Gemini">Gemini</option>
                    <option value="Groq">Groq</option>
                    <option value="OpenAI">OpenAI</option>
                  </select>

                  <small className="field-help">
                    Auto lets the backend choose an available provider.
                  </small>
                </label>
              </div>

              <button
                disabled={busy || tokenLimitExceeded}
                className="primary"
              >
                {busy
                  ? 'Analysing complaint…'
                  : '✦ Analyse complaint & create ticket'}
              </button>
            </form>

            {result && (
              <div className="result-panel">
                <div className="result-heading">
                  <span className="success-icon">✓</span>

                  <div>
                    <h3>Ticket #{result.ticket_id} created</h3>
                    <p className="muted">AI analysis completed</p>
                  </div>
                </div>

                <div className="chips">
                  <span>{result.analysis?.category}</span>
                  <span>{result.analysis?.priority} priority</span>
                  <span>{result.analysis?.sentiment}</span>
                </div>

                <h4>AI summary</h4>
                <p>{result.analysis?.summary}</p>

                <h4>Suggested response</h4>
                <p>{result.analysis?.suggested_response}</p>

                <div className="result-meta">
                  Provider: {result.analysis?.provider || result.provider || 'Not supplied'}
                  {' · '}Mode: {result.analysis?.mode || result.mode || 'Not supplied'}
                  {' · '}Verification: {
                    result.verification?.agreement === true
                      ? 'Agreement'
                      : result.verification?.agreement === false
                        ? 'Review needed'
                        : 'Unavailable'
                  }
                </div>

                <div className="usage-panel">
                  <h4>Complaint information</h4>

                  <div className="usage-grid">
                    <div>
                      <small>Selected model</small>
                      <strong>
                        {result.frontend_usage?.selected_model || 'Auto'}
                      </strong>
                    </div>

                    <div>
                      <small>Provider used</small>
                      <strong>
                        {result.analysis?.provider || result.provider || 'Not supplied'}
                      </strong>
                    </div>

                    <div>
                      <small>Complaint tokens</small>
                      <strong>
                        {result.frontend_usage?.complaint_tokens ?? '—'}
                      </strong>
                    </div>

                    <div>
                      <small>Maximum allowed</small>
                      <strong>
                        {result.frontend_usage?.max_complaint_tokens ?? MAX_COMPLAINT_TOKENS} tokens
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {page === 'Ticket Management' && (
          <section className="panel">
            <div className="panelhead">
              <div>
                <h3>Ticket management</h3>
                <p className="muted">
                  Search and filter customer support tickets
                </p>
              </div>

              <button
                className="primary"
                onClick={() => changePage('Create Ticket')}
              >
                ＋ New ticket
              </button>
            </div>

            <div className="filters">
              <input
                placeholder="Search by ticket, customer or category..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />

              <select
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
              >
                <option>All</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option>All</option>
                <option>Open</option>
                <option>In Progress</option>
                <option>Resolved</option>
                <option>Closed</option>
              </select>
            </div>

            <TicketTable tickets={filteredTickets} />

            <p className="muted result-count">
              Showing {filteredTickets.length} of {tickets.length} tickets
            </p>
          </section>
        )}

        {page === 'AI Workflow Monitor' && (
          <>
            <section className="stats">
              <StatCard label="Primary AI provider" value="Gemini" icon="✦" tone="blue" />
              <StatCard label="Verification provider" value="Groq" icon="◇" tone="green" />
              <StatCard label="Tickets analysed" value={tickets.length} icon="▤" tone="amber" />
              <StatCard label="Verified tickets" value={verificationCount} icon="✓" tone="green" />
            </section>

            <section className="panel">
              <div className="panelhead">
                <div>
                  <h3>Multi-model AI workflow</h3>
                  <p className="muted">
                    How a customer complaint moves through the AI pipeline
                  </p>
                </div>
              </div>

              <div className="workflow">
                <WorkflowStep
                  number="01"
                  title="Customer complaint"
                  description="Complaint and customer details are submitted through the frontend."
                />

                <div className="workflow-arrow">↓</div>

                <WorkflowStep
                  number="02"
                  title="Primary analysis"
                  description="The selected provider (or Auto mode) analyses the complaint and generates structured JSON with category, priority, sentiment and suggested response."
                />

                <div className="workflow-arrow">↓</div>

                <WorkflowStep
                  number="03"
                  title="Independent verification"
                  description="A second model independently analyses the complaint for comparison."
                />

                <div className="workflow-arrow">↓</div>

                <WorkflowStep
                  number="04"
                  title="Verification result"
                  description="The application records whether both model outputs agree. Disagreements should be reviewed."
                />

                <div className="workflow-arrow">↓</div>

                <WorkflowStep
                  number="05"
                  title="Database and audit logs"
                  description="Ticket information and model activity are saved for later review."
                />
              </div>

              <div className="notice">
                This panel describes the configured workflow. Provider activity
                and agreement values depend on actual API responses and stored logs.
              </div>
            </section>
          </>
        )}

        {page === 'Evaluation Lab' && (
          <section className="panel">
            <div className="panelhead">
              <div>
                <h3>CA4 evaluation lab</h3>
                <p className="muted">
                  Run and review the ten required GenAI evaluation scenarios.
                </p>
              </div>

              <span className="tag-blue">10 scenarios</span>
            </div>

            <div className="evaluation-intro">
              <div>
                <strong>Evaluation suite</strong>
                <p>
                  Tests input validation, model behaviour, structured output,
                  provider fallback, cost controls and business rules.
                </p>
              </div>

              <button
                className="primary"
                disabled={busy}
                onClick={runTests}
              >
                {busy ? 'Running tests…' : '▶ Run all 10 scenarios'}
              </button>
            </div>

            {tests && (
              <div className="evaluation-summary">
                <div>
                  <small>Total</small>
                  <strong>{tests.count ?? tests.results?.length ?? 0}</strong>
                </div>

                <div>
                  <small>Passed</small>
                  <strong className="green-text">{tests.passed ?? '—'}</strong>
                </div>

                <div>
                  <small>Failed</small>
                  <strong className="red-text">{tests.failed ?? '—'}</strong>
                </div>
              </div>
            )}

            {tests?.results?.length > 0 && (
              <EvaluationTable results={tests.results} />
            )}

            {evaluations.length > 0 && (
              <>
                <h3 className="subheading">Saved evaluation history</h3>
                <EvaluationHistory items={evaluations} />
              </>
            )}

            {!tests && evaluations.length === 0 && (
              <p className="muted empty-state">
                Run the evaluation suite to view scenario results and saved history.
              </p>
            )}
          </section>
        )}

        {page === 'Analytics' && (
          <>
            <section className="stats">
              <StatCard label="Total tickets" value={total} icon="▤" tone="blue" />
              <StatCard label="High priority" value={high} icon="⚑" tone="red" />
              <StatCard label="Open" value={open} icon="◷" tone="amber" />
              <StatCard label="Resolved" value={resolved} icon="✓" tone="green" />
            </section>

            <div className="content-grid">
              <section className="panel">
                <h3>Priority distribution</h3>
                <p className="muted">Current ticket count by priority</p>

                <PriorityBars
                  counts={priorityCounts}
                  max={maxPriority}
                />
              </section>

              <section className="panel">
                <h3>Ticket status distribution</h3>
                <p className="muted">Current ticket count by status</p>

                {['Open', 'In Progress', 'Resolved', 'Closed'].map(s => {
                  const count = stats.by_status?.[s] ??
                    tickets.filter(t => t.status === s).length;

                  return (
                    <div className="status-row" key={s}>
                      <span>{s}</span>
                      <strong>{count}</strong>
                    </div>
                  );
                })}
              </section>
            </div>

            <section className="panel">
              <h3>Recent ticket activity</h3>
              <TicketTable tickets={tickets.slice(0, 10)} />
            </section>
          </>
        )}

        {page === 'AI Usage & Cost' && (
          <section className="panel">
            <div className="panelhead">
              <div>
                <h3>AI usage and cost monitoring</h3>
                <p className="muted">
                  Provider activity recorded by the backend
                </p>
              </div>

              <button className="secondary" onClick={loadLogs}>
                ↻ Refresh logs
              </button>
            </div>

            <div className="notice">
              Cost and token values are approximate estimates from the
              current backend implementation, not provider billing statements.
            </div>

            {logs.length ? (
              <GenericTable rows={logs} />
            ) : (
              <p className="empty-state muted">
                No provider logs were returned. Check the backend /api/logs response.
              </p>
            )}
          </section>
        )}

        {page === 'Audit Logs' && (
          <section className="panel">
            <div className="panelhead">
              <div>
                <h3>Audit Logs</h3>
                <p className="muted">
                  Recorded application and ticket activity
                </p>
              </div>

              <button className="secondary" onClick={loadLogs}>
                ↻ Refresh
              </button>
            </div>

            <div className="stats">
              <StatCard
                label="Total audit events"
                value={auditLogs.length}
                icon="≡"
                tone="blue"
              />

              <StatCard
                label="Tickets created"
                value={auditLogs.filter(x => x.action === 'TICKET_CREATED').length}
                icon="＋"
                tone="green"
              />
            </div>

            {auditLogs.length > 0 ? (
              <AuditTable rows={auditLogs} />
            ) : (
              <p className="empty-state muted">
                No audit records found.
              </p>
            )}
          </section>
        )}

        <footer>
          SupportIQ · AI-assisted customer support · Human approval required for consequential actions
        </footer>
      </main>
    </div>
  );
}

// Login and registration screen.
function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (mode === 'register') {
        await onRegister(name, email, password);
      } else {
        await onLogin(email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand auth-brand">
          <span>✦</span> SupportIQ
        </div>

        <h2>
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h2>

        <p className="muted">
          {mode === 'login'
            ? 'Sign in to access your support workspace.'
            : 'Register to start using SupportIQ.'}
        </p>

        <form onSubmit={submit}>
          {mode === 'register' && (
            <label>
              Full name
              <input
                required
                minLength="2"
                maxLength="100"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter your name"
              />
            </label>
          )}

          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              minLength="8"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </label>

          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="primary auth-submit"
            disabled={busy}
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Login'
                : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login'
            ? "Don't have an account?"
            : 'Already have an account?'}

          {' '}

          <button
            type="button"
            className="text-button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
          >
            {mode === 'login' ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={'stat-icon ' + tone}>{icon}</div>
      <small>{label}</small>
      <h2>{value ?? 0}</h2>
    </article>
  );
}

function TicketTable({ tickets }) {
  if (!tickets?.length) {
    return (
      <p className="empty-state muted">
        No tickets found. Create your first ticket.
      </p>
    );
  }

  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Customer</th>
            <th>Category</th>
            <th>Priority</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {tickets.map((t, i) => (
            <tr key={t.id || i}>
              <td className="ticket-id">#{t.id}</td>

              <td>
                <strong>{t.customer_name || '—'}</strong>
                <small className="cell-sub">{t.email || ''}</small>
              </td>

              <td>{t.category || '—'}</td>

              <td>
                <span className={'priority ' + (t.priority || '').toLowerCase()}>
                  {t.priority || '—'}
                </span>
              </td>

              <td>
                <span className="status-pill">{t.status || '—'}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PriorityBars({ counts, max }) {
  return (
    <div className="bars">
      {counts.map(x => (
        <div className="bar-row" key={x.name}>
          <div className="bar-label">
            <span>{x.name}</span>
            <strong>{x.count}</strong>
          </div>

          <div className="bar-track">
            <div
              className={'bar-fill ' + x.name.toLowerCase()}
              style={{ width: `${(x.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function WorkflowStep({ number, title, description }) {
  return (
    <div className="workflow-step">
      <span>{number}</span>
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
    </div>
  );
}

function EvaluationTable({ results }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Scenario</th>
            <th>Status</th>
            <th>Expected</th>
            <th>Actual</th>
          </tr>
        </thead>

        <tbody>
          {results.map((t, i) => (
            <tr key={i}>
              <td><strong>{t.test}</strong></td>

              <td>
                <span className={t.status === 'PASS' ? 'status-pill pass' : 'status-pill fail'}>
                  {t.status}
                </span>
              </td>

              <td>{t.expected || '—'}</td>
              <td>{t.actual || t.demonstration || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EvaluationHistory({ items }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Test</th>
            <th>Result</th>
            <th>Expected</th>
            <th>Actual</th>
          </tr>
        </thead>

        <tbody>
          {items.map((x, i) => (
            <tr key={x.id || i}>
              <td>{x.test_name || x.test || '—'}</td>

              <td>
                <span className={x.passed ? 'status-pill pass' : 'status-pill fail'}>
                  {x.passed ? 'PASS' : 'FAIL'}
                </span>
              </td>

              <td>{x.expected || '—'}</td>
              <td>{x.actual || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GenericTable({ rows }) {
  const keys = [
    ...new Set(rows.flatMap(row => Object.keys(row)))
  ].slice(0, 7);

  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {keys.map(k => (
              <th key={k}>{k.replaceAll('_', ' ')}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}>
              {keys.map(k => (
                <td key={k}>
                  {typeof row[k] === 'object'
                    ? JSON.stringify(row[k])
                    : String(row[k] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AuditTable({ rows }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Audit ID</th>
            <th>Ticket ID</th>
            <th>Action</th>
            <th>Details</th>
            <th>Created At</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => {
            let details = row.details;

            try {
              if (typeof details === 'string') {
                details = JSON.parse(details);
              }
            } catch {
              // Keep original details when they are not valid JSON.
            }

            return (
              <tr key={row.id || index}>
                <td>#{row.id ?? '—'}</td>
                <td>#{row.ticket_id ?? '—'}</td>

                <td>
                  <span className="status-pill">
                    {row.action || '—'}
                  </span>
                </td>

                <td>
                  <pre
                    style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      fontSize: '12px',
                      maxWidth: '400px',
                      margin: 0
                    }}
                  >
                    {details && typeof details === 'object'
                      ? JSON.stringify(details, null, 2)
                      : String(details || '—')}
                  </pre>
                </td>

                <td>{row.created_at || '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
