import React, { useMemo, useState } from 'react';
import { RefreshCw, ScrollText, Plus, ShieldAlert, UserCheck, AlertTriangle, Search, ChevronDown, ChevronRight } from 'lucide-react';
import { Card, KPI, Empty } from '../components/ui';

const META = {
  TICKET_CREATED: { icon: Plus, tone: 'green' },
  HUMAN_REVIEW: { icon: UserCheck, tone: 'violet' },
  AI_PROVIDER_FAILURE: { icon: AlertTriangle, tone: 'red' }
};

function parse(details) {
  if (typeof details !== 'string') return details;
  try { return JSON.parse(details); } catch { return details; }
}

export default function AuditLogs({ rows, loadLogs }) {
  const [q, setQ] = useState('');
  const [action, setAction] = useState('All');
  const [open, setOpen] = useState({});
  const actions = useMemo(() => ['All', ...new Set(rows.map(r => r.action).filter(Boolean))], [rows]);
  const filtered = rows.filter(r =>
    (action === 'All' || r.action === action) &&
    (!q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="page">
      <section className="kpi-grid">
        <KPI label="Total audit events" value={rows.length} icon={ScrollText} tone="blue" />
        <KPI label="Tickets created" value={rows.filter(r => r.action === 'TICKET_CREATED').length} icon={Plus} tone="green" />
        <KPI label="Human reviews" value={rows.filter(r => r.action === 'HUMAN_REVIEW').length} icon={UserCheck} tone="violet" />
        <KPI label="Provider failures" value={rows.filter(r => r.action === 'AI_PROVIDER_FAILURE').length} icon={ShieldAlert} tone="red" />
      </section>

      <Card title="Activity timeline" subtitle="Recorded application and ticket activity"
        actions={<>
          <div className="search-box sm"><Search size={14} /><input placeholder="Search events…" value={q} onChange={e => setQ(e.target.value)} /></div>
          <select value={action} onChange={e => setAction(e.target.value)}>
            {actions.map(a => <option key={a}>{a}</option>)}
          </select>
          <button className="btn secondary" onClick={loadLogs}><RefreshCw size={14} /> Refresh</button>
        </>}>
        {filtered.length === 0 ? <Empty icon={ScrollText} title="No audit records found" /> : (
          <ol className="timeline">
            {filtered.map((r, i) => {
              const m = META[r.action] || { icon: ScrollText, tone: 'slate' };
              const d = parse(r.details);
              const isOpen = open[r.id ?? i];
              return (
                <li key={r.id ?? i}>
                  <span className={`tl-dot ${m.tone}`}><m.icon size={14} /></span>
                  <div className="tl-body">
                    <div className="tl-head" onClick={() => setOpen({ ...open, [r.id ?? i]: !isOpen })}>
                      <strong>{(r.action || 'EVENT').replaceAll('_', ' ')}</strong>
                      {r.ticket_id && <span className="ticket-id">#{r.ticket_id}</span>}
                      <small>{r.created_at}</small>
                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </div>
                    {isOpen && (
                      <pre className="code">{d && typeof d === 'object' ? JSON.stringify(d, null, 2) : String(d || '—')}</pre>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </div>
  );
}
