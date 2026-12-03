import React from 'react';
import { Inbox, Cpu, GitCompare, ShieldCheck, Database, Sparkles, ArrowRight, ArrowDown } from 'lucide-react';
import { Card, KPI, Badge } from '../components/ui';
import { Donut } from '../components/charts';
import { isVerified, needsReview } from '../utils';

const STEPS = [
  { icon: Inbox, title: 'Customer complaint', text: 'Complaint and customer details are submitted from the frontend and validated (length, token limit, email).', tone: 'blue' },
  { icon: Cpu, title: 'Primary analysis', text: 'The selected provider (or Auto) returns structured JSON: category, priority, sentiment and suggested response.', tone: 'violet' },
  { icon: GitCompare, title: 'Independent verification', text: 'A second model analyses the same complaint independently for comparison.', tone: 'teal' },
  { icon: ShieldCheck, title: 'Verification & rules', text: 'Agreement is recorded; disagreements and risky actions are flagged for human review.', tone: 'amber' },
  { icon: Database, title: 'Database & audit logs', text: 'Ticket data, model activity, tokens and cost estimates are stored for later review.', tone: 'green' }
];

export default function Workflow({ tickets, logs }) {
  const verified = tickets.filter(isVerified).length;
  const review = tickets.filter(needsReview).length;
  const providers = {};
  logs.forEach(l => {
    const p = l.provider || 'Unknown';
    providers[p] = providers[p] || { calls: 0, ok: 0 };
    providers[p].calls++;
    if (String(l.status || '').toLowerCase().match(/success|ok|completed/)) providers[p].ok++;
  });
  const palette = ['var(--blue)', 'var(--violet)', 'var(--teal)', 'var(--amber)', 'var(--pink)'];

  return (
    <div className="page">
      <section className="kpi-grid">
        <KPI label="Primary AI provider" value="Gemini" icon={Sparkles} tone="blue" />
        <KPI label="Verification provider" value="Groq" icon={GitCompare} tone="green" />
        <KPI label="Tickets analysed" value={tickets.length} icon={Cpu} tone="amber" />
        <KPI label="Verified tickets" value={verified} icon={ShieldCheck} tone="violet" hint={`${review} need human review`} />
      </section>

      <Card title="Multi-model AI workflow" subtitle="How a customer complaint moves through the pipeline">
        <div className="pipeline">
          {STEPS.map((s, i) => (
            <React.Fragment key={s.title}>
              <div className={`node ${s.tone}`} style={{ animationDelay: `${i * 90}ms` }}>
                <span className="node-num">0{i + 1}</span>
                <span className="node-icon"><s.icon size={20} /></span>
                <strong>{s.title}</strong>
                <p>{s.text}</p>
              </div>
              {i < STEPS.length - 1 && (
                <div className="pipe-arrow"><ArrowRight className="h" size={20} /><ArrowDown className="v" size={20} /></div>
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="notice">This panel shows the configured workflow. Provider activity and agreement depend on actual API responses and stored logs.</div>
      </Card>

      <div className="grid g-2">
        <Card title="Provider activity" subtitle="Calls recorded in model logs">
          {Object.keys(providers).length === 0 ? <p className="muted center">No provider activity recorded yet.</p> :
            <Donut centerLabel="Calls" segments={Object.entries(providers).map(([label, v], i) => ({ label, value: v.calls, color: palette[i % palette.length] }))} />}
        </Card>
        <Card title="Verification outcome" subtitle="Across all tickets">
          <Donut centerLabel="Tickets" segments={[
            { label: 'Verified', value: verified, color: 'var(--green)' },
            { label: 'Needs review', value: review, color: 'var(--red)' },
            { label: 'Other', value: Math.max(0, tickets.length - verified - review), color: 'var(--slate)' }
          ]} />
        </Card>
      </div>
    </div>
  );
}
