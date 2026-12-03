import React, { useMemo, useState } from 'react';
import { Search, Plus, Download, LayoutList, Columns3, ShieldAlert, Copy, Mail, Hash, Calendar, CheckCircle2, XCircle, Ticket } from 'lucide-react';
import { Card, Badge, Avatar, Empty, Tabs, Drawer, SortHead, STATUSES, priorityTone, statusTone, sentimentTone } from '../components/ui';
import { downloadCSV, req, timeAgo } from '../api';
import { needsReview, isVerified } from '../utils';

const PRI_ORDER = { High: 3, Medium: 2, Low: 1 };

export default function Tickets({ tickets, go, toast, refresh, selected, setSelected }) {
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('All');
  const [status, setStatus] = useState('All');
  const [view, setView] = useState('table');
  const [sort, setSort] = useState({ field: 'id', dir: 'desc' });

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    const list = tickets.filter(t => {
      const m = !term || String(t.id).includes(term) || (t.customer_name || '').toLowerCase().includes(term) ||
        (t.email || '').toLowerCase().includes(term) || (t.category || '').toLowerCase().includes(term) ||
        (t.order_id || '').toLowerCase().includes(term);
      return m && (priority === 'All' || t.priority === priority) && (status === 'All' || t.status === status);
    });
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sort.field === 'priority') return ((PRI_ORDER[a.priority] || 0) - (PRI_ORDER[b.priority] || 0)) * dir;
      const av = a[sort.field] ?? '', bv = b[sort.field] ?? '';
      return (av > bv ? 1 : av < bv ? -1 : 0) * dir;
    });
  }, [tickets, search, priority, status, sort]);

  const statusTabs = [{ value: 'All', label: 'All', count: tickets.length },
    ...STATUSES.map(s => ({ value: s, label: s, count: tickets.filter(t => t.status === s).length }))];

  return (
    <div className="page">
      <Card pad={false}>
        <div className="toolbar">
          <div className="search-box"><Search size={16} />
            <input placeholder="Search ticket, customer, email, order…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select value={priority} onChange={e => setPriority(e.target.value)} aria-label="Priority filter">
            <option value="All">All priorities</option><option>High</option><option>Medium</option><option>Low</option>
          </select>
          <div className="seg">
            <button className={view === 'table' ? 'on' : ''} onClick={() => setView('table')} title="Table view"><LayoutList size={16} /></button>
            <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')} title="Board view"><Columns3 size={16} /></button>
          </div>
          <button className="btn secondary" onClick={() => { downloadCSV(filtered, 'tickets.csv'); toast('Exported', `${filtered.length} tickets saved as CSV`, 'success'); }}>
            <Download size={15} /> Export
          </button>
          <button className="btn primary" onClick={() => go('Create Ticket')}><Plus size={16} /> New ticket</button>
        </div>
        <div className="toolbar-tabs"><Tabs tabs={statusTabs} value={status} onChange={setStatus} /></div>

        {filtered.length === 0 ? (
          <Empty icon={Ticket} title="No tickets match" text="Try changing your search or filters." />
        ) : view === 'table' ? (
          <div className="tablewrap">
            <table className="data">
              <thead>
                <tr>
                  <SortHead label="Ticket" field="id" sort={sort} setSort={setSort} />
                  <SortHead label="Customer" field="customer_name" sort={sort} setSort={setSort} />
                  <SortHead label="Category" field="category" sort={sort} setSort={setSort} />
                  <SortHead label="Priority" field="priority" sort={sort} setSort={setSort} />
                  <th>Sentiment</th>
                  <SortHead label="Status" field="status" sort={sort} setSort={setSort} />
                  <th>AI check</th>
                  <SortHead label="Created" field="created_at" sort={sort} setSort={setSort} />
                </tr>
              </thead>
              <tbody>
                {filtered.map(t => (
                  <tr key={t.id} className="clickable" onClick={() => setSelected(t)}>
                    <td className="ticket-id">#{t.id}</td>
                    <td>
                      <div className="person"><Avatar name={t.customer_name || '?'} size={30} />
                        <div><strong>{t.customer_name}</strong><small>{t.email}</small></div>
                      </div>
                    </td>
                    <td>{t.category || '—'}</td>
                    <td><Badge tone={priorityTone(t.priority)} dot>{t.priority || '—'}</Badge></td>
                    <td>{t.sentiment ? <Badge tone={sentimentTone(t.sentiment)}>{t.sentiment}</Badge> : '—'}</td>
                    <td><Badge tone={statusTone(t.status)}>{t.status}</Badge></td>
                    <td>
                      {needsReview(t) ? <Badge tone="red"><ShieldAlert size={11} /> Review</Badge>
                        : isVerified(t) ? <Badge tone="green"><CheckCircle2 size={11} /> Verified</Badge>
                          : <Badge tone="slate">Unverified</Badge>}
                    </td>
                    <td className="muted-cell">{timeAgo(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="board">
            {STATUSES.map(s => {
              const col = filtered.filter(t => t.status === s);
              return (
                <div className="board-col" key={s}>
                  <div className="board-head"><Badge tone={statusTone(s)} dot>{s}</Badge><span>{col.length}</span></div>
                  {col.map(t => (
                    <article key={t.id} className="board-card" onClick={() => setSelected(t)}>
                      <div className="board-top"><span className="ticket-id">#{t.id}</span><Badge tone={priorityTone(t.priority)} dot>{t.priority}</Badge></div>
                      <strong>{t.customer_name}</strong>
                      <p>{t.summary || t.complaint}</p>
                      <div className="board-foot"><span>{t.category || '—'}</span><span>{timeAgo(t.created_at)}</span></div>
                    </article>
                  ))}
                  {col.length === 0 && <p className="muted center">Empty</p>}
                </div>
              );
            })}
          </div>
        )}
        <div className="table-foot">Showing {filtered.length} of {tickets.length} tickets</div>
      </Card>

      <TicketDrawer ticket={selected} onClose={() => setSelected(null)} toast={toast} refresh={refresh} setSelected={setSelected} />
    </div>
  );
}

export function TicketDrawer({ ticket, onClose, toast, refresh, setSelected }) {
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState('');
  const t = ticket;

  async function changeStatus(status) {
    setBusy(true);
    try {
      await req(`/api/tickets/${t.id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setSelected({ ...t, status });
      toast('Status updated', `Ticket #${t.id} → ${status}`, 'success');
      await refresh();
    } catch (e) { toast('Update failed', e.message, 'error'); }
    finally { setBusy(false); }
  }

  async function review(decision) {
    setBusy(true);
    try {
      await req(`/api/tickets/${t.id}/review`, {
        method: 'POST', headers: { 'X-Admin-Approval-Token': token }, body: JSON.stringify({ decision })
      });
      toast('Review recorded', `Ticket #${t.id} ${decision === 'approve' ? 'approved' : 'rejected'}`, 'success');
      setSelected(null);
      await refresh();
    } catch (e) { toast('Review failed', e.message, 'error'); }
    finally { setBusy(false); }
  }

  return (
    <Drawer open={!!t} onClose={onClose} title={t ? `Ticket #${t.id}` : ''}>
      {t && (
        <div className="detail">
          <div className="detail-person">
            <Avatar name={t.customer_name || '?'} size={46} />
            <div>
              <strong>{t.customer_name}</strong>
              <small><Mail size={12} /> {t.email}</small>
            </div>
          </div>

          <div className="chips">
            <Badge tone={priorityTone(t.priority)} dot>{t.priority} priority</Badge>
            {t.sentiment && <Badge tone={sentimentTone(t.sentiment)}>{t.sentiment}</Badge>}
            {t.category && <Badge tone="blue">{t.category}</Badge>}
            {isVerified(t) && <Badge tone="green"><CheckCircle2 size={11} /> Verified</Badge>}
          </div>

          <div className="meta-row compact">
            <div><small><Hash size={11} /> Order</small><b>{t.order_id || '—'}</b></div>
            <div><small><Calendar size={11} /> Created</small><b>{t.created_at || '—'}</b></div>
          </div>

          <h4>Status</h4>
          <div className="status-steps">
            {STATUSES.map(s => (
              <button key={s} disabled={busy || s === t.status} className={s === t.status ? 'on' : ''} onClick={() => changeStatus(s)}>{s}</button>
            ))}
          </div>

          <h4>Customer complaint</h4>
          <div className="callout"><p>{t.complaint}</p></div>

          {t.summary && <><h4>AI summary</h4><div className="callout"><p>{t.summary}</p></div></>}

          {t.suggested_response && (
            <>
              <div className="callout-head"><h4>Suggested response</h4>
                <button className="icon-btn" onClick={() => { navigator.clipboard?.writeText(t.suggested_response); toast('Copied', 'Response copied', 'success'); }}><Copy size={14} /></button>
              </div>
              <div className="callout accent"><p>{t.suggested_response}</p></div>
            </>
          )}

          {needsReview(t) && (
            <div className="review-box">
              <h4><ShieldAlert size={15} /> Human review required</h4>
              <p className="muted">This ticket must be approved by an administrator before it can be resolved.</p>
              <input type="password" placeholder="Admin approval token" value={token} onChange={e => setToken(e.target.value)} />
              <div className="row">
                <button className="btn success" disabled={busy || !token} onClick={() => review('approve')}><CheckCircle2 size={15} /> Approve</button>
                <button className="btn danger" disabled={busy || !token} onClick={() => review('reject')}><XCircle size={15} /> Reject</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
