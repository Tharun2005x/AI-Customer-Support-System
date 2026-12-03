import React from 'react';
import { Ticket, Flag, Clock, CheckCircle2 } from 'lucide-react';
import { Card, KPI, SENTIMENT_COLOR, STATUS_COLOR, STATUSES, Badge, priorityTone, statusTone } from '../components/ui';
import { Donut, AreaChart, HBars, VBars } from '../components/charts';
import { lastNDays, countBy } from '../utils';
import { timeAgo } from '../api';

export default function Analytics({ tickets, stats }) {
  const total = stats.total ?? tickets.length;
  const high = stats.high_priority ?? tickets.filter(t => t.priority === 'High').length;
  const open = stats.by_status?.Open ?? tickets.filter(t => t.status === 'Open').length;
  const resolved = stats.by_status?.Resolved ?? tickets.filter(t => t.status === 'Resolved').length;
  const days = lastNDays(tickets, 30);
  const priority = countBy(tickets, 'priority');
  const sentiment = countBy(tickets, 'sentiment');
  const cats = Object.entries(countBy(tickets, 'category')).sort((a, b) => b[1] - a[1]);
  const palette = ['var(--blue)', 'var(--violet)', 'var(--teal)', 'var(--amber)', 'var(--pink)', 'var(--green)'];

  return (
    <div className="page">
      <section className="kpi-grid">
        <KPI label="Total tickets" value={total} icon={Ticket} tone="blue" />
        <KPI label="High priority" value={high} icon={Flag} tone="red" />
        <KPI label="Open" value={open} icon={Clock} tone="amber" />
        <KPI label="Resolved" value={resolved} icon={CheckCircle2} tone="green" />
      </section>

      <Card title="30-day trend" subtitle="Tickets created, high priority and resolved">
        <AreaChart height={250} labels={days.labels} series={[
          { name: 'Created', data: days.total, color: 'var(--blue)' },
          { name: 'High priority', data: days.high, color: 'var(--red)' },
          { name: 'Resolved', data: days.resolved, color: 'var(--green)' }
        ]} />
      </Card>

      <div className="grid g-3">
        <Card title="Priority distribution">
          <Donut size={150} thickness={18} centerLabel="Tickets" segments={[
            { label: 'High', value: priority.High || 0, color: 'var(--red)' },
            { label: 'Medium', value: priority.Medium || 0, color: 'var(--amber)' },
            { label: 'Low', value: priority.Low || 0, color: 'var(--green)' }
          ]} />
        </Card>
        <Card title="Sentiment">
          <Donut size={150} thickness={18} centerLabel="Tickets" segments={
            ['Negative', 'Neutral', 'Positive'].map(s => ({ label: s, value: sentiment[s] || 0, color: SENTIMENT_COLOR[s] }))} />
        </Card>
        <Card title="Status">
          <VBars height={170} items={STATUSES.map(s => ({
            label: s, value: stats.by_status?.[s] ?? tickets.filter(t => t.status === s).length, color: STATUS_COLOR[s]
          }))} />
        </Card>
      </div>

      <div className="grid g-1-2">
        <Card title="Categories" subtitle="Most common issue types">
          <HBars items={cats.slice(0, 8).map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }))} />
        </Card>
        <Card title="Recent ticket activity" pad={false}>
          <div className="tablewrap">
            <table className="data">
              <thead><tr><th>Ticket</th><th>Customer</th><th>Category</th><th>Priority</th><th>Status</th><th>When</th></tr></thead>
              <tbody>
                {tickets.slice(0, 8).map(t => (
                  <tr key={t.id}>
                    <td className="ticket-id">#{t.id}</td>
                    <td><strong>{t.customer_name}</strong></td>
                    <td>{t.category || '—'}</td>
                    <td><Badge tone={priorityTone(t.priority)} dot>{t.priority}</Badge></td>
                    <td><Badge tone={statusTone(t.status)}>{t.status}</Badge></td>
                    <td className="muted-cell">{timeAgo(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
