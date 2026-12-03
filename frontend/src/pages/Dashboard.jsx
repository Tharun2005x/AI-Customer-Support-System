import React from 'react';
import { Ticket, Flag, Clock, CheckCircle2, Plus, ArrowRight, ShieldAlert, Sparkles, TrendingUp } from 'lucide-react';
import { Card, KPI, Badge, priorityTone, statusTone, Avatar, Empty } from '../components/ui';
import { Sparkline, Donut, AreaChart, HBars } from '../components/charts';
import { lastNDays, countBy, needsReview } from '../utils';
import { timeAgo } from '../api';

export default function Dashboard({ user, tickets, stats, loading, go, openTicket }) {
  const total = stats.total ?? tickets.length;
  const high = stats.high_priority ?? tickets.filter(t => t.priority === 'High').length;
  const open = stats.by_status?.Open ?? tickets.filter(t => t.status === 'Open').length;
  const resolved = stats.by_status?.Resolved ?? tickets.filter(t => t.status === 'Resolved').length;
  const review = stats.human_review_required ?? tickets.filter(needsReview).length;

  const days = lastNDays(tickets, 14);
  const priority = countBy(tickets, 'priority');
  const category = Object.entries(countBy(tickets, 'category')).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const resolution = total ? Math.round((resolved / total) * 100) : 0;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const queue = tickets.filter(needsReview).slice(0, 4);

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-glow" />
        <div className="hero-text">
          <span className="eyebrow"><Sparkles size={13} /> Customer support intelligence</span>
          <h2>{greet}, {user.name.split(' ')[0]}.</h2>
          <p>
            You have <strong>{open}</strong> open ticket{open === 1 ? '' : 's'}
            {high > 0 && <>, <strong>{high}</strong> marked high priority</>}
            {review > 0 && <> and <strong>{review}</strong> awaiting human review</>}.
          </p>
          <div className="hero-actions">
            <button className="btn white" onClick={() => go('Create Ticket')}><Plus size={16} /> New ticket</button>
            <button className="btn ghost-light" onClick={() => go('Ticket Management')}>Open queue <ArrowRight size={15} /></button>
          </div>
        </div>
        <div className="hero-ring">
          <div className="hero-ring-box">
            <svg viewBox="0 0 120 120" width="132" height="132">
              <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="10" />
              <circle cx="60" cy="60" r="50" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${(resolution / 100) * 314} 314`} transform="rotate(-90 60 60)" />
            </svg>
            <div><strong>{resolution}%</strong><span>Resolution rate</span></div>
          </div>
        </div>
      </section>

      <section className="kpi-grid">
        <KPI label="Total tickets" value={total} icon={Ticket} tone="blue" spark={<Sparkline data={days.total} color="var(--blue)" />} />
        <KPI label="High priority" value={high} icon={Flag} tone="red" spark={<Sparkline data={days.high} color="var(--red)" />} />
        <KPI label="Open tickets" value={open} icon={Clock} tone="amber" hint={`${tickets.filter(t => t.status === 'In Progress').length} in progress`} spark={<Sparkline data={days.total} color="var(--amber)" />} />
        <KPI label="Resolved" value={resolved} icon={CheckCircle2} tone="green" spark={<Sparkline data={days.resolved} color="var(--green)" />} />
      </section>

      <div className="grid g-2-1">
        <Card title="Ticket volume" subtitle="Last 14 days"
          actions={<Badge tone="blue"><TrendingUp size={12} /> Live</Badge>}>
          <AreaChart labels={days.labels} series={[
            { name: 'Created', data: days.total, color: 'var(--blue)' },
            { name: 'High priority', data: days.high, color: 'var(--red)' },
            { name: 'Resolved', data: days.resolved, color: 'var(--green)' }
          ]} />
        </Card>

        <Card title="Priority mix" subtitle="Current distribution">
          <Donut centerLabel="Tickets" centerValue={tickets.length} segments={[
            { label: 'High', value: priority.High || 0, color: 'var(--red)' },
            { label: 'Medium', value: priority.Medium || 0, color: 'var(--amber)' },
            { label: 'Low', value: priority.Low || 0, color: 'var(--green)' }
          ]} />
        </Card>
      </div>

      <div className="grid g-2-1">
        <Card title="Recent tickets" subtitle="Latest customer support activity"
          actions={<button className="link" onClick={() => go('Ticket Management')}>View all <ArrowRight size={13} /></button>} pad={false}>
          {loading ? <div className="pad"><p className="muted">Loading…</p></div> :
            tickets.length === 0 ? <Empty icon={Ticket} title="No tickets yet" text="Create your first ticket to see AI analysis." /> :
              <ul className="feed">
                {tickets.slice(0, 6).map(t => (
                  <li key={t.id} onClick={() => openTicket(t)}>
                    <Avatar name={t.customer_name || '?'} />
                    <div className="feed-main">
                      <strong>{t.customer_name}</strong>
                      <small>{t.summary || t.complaint}</small>
                    </div>
                    <div className="feed-side">
                      <Badge tone={priorityTone(t.priority)} dot>{t.priority || '—'}</Badge>
                      <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                      <small>{timeAgo(t.created_at)}</small>
                    </div>
                  </li>
                ))}
              </ul>}
        </Card>

        <div className="stack">
          <Card title="Review queue" subtitle="Needs human approval"
            actions={review > 0 && <Badge tone="red">{review}</Badge>}>
            {queue.length === 0 ? (
              <p className="muted center"><ShieldAlert size={16} style={{ verticalAlign: -3 }} /> Nothing waiting for review</p>
            ) : (
              <ul className="mini-list">
                {queue.map(t => (
                  <li key={t.id} onClick={() => openTicket(t)}>
                    <span className="ticket-id">#{t.id}</span>
                    <span>{t.customer_name}</span>
                    <Badge tone="red">Review</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Top categories">
            <HBars items={category.map(([label, value], i) => ({ label, value, color: ['var(--blue)', 'var(--violet)', 'var(--teal)', 'var(--amber)', 'var(--pink)'][i] }))} />
          </Card>
        </div>
      </div>
    </div>
  );
}
