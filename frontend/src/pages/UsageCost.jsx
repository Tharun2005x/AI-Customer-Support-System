import React, { useMemo, useState } from 'react';
import { RefreshCw, Coins, Cpu, Activity, Layers, Search } from 'lucide-react';
import { Card, KPI, Badge, Empty } from '../components/ui';
import { Donut, HBars, Sparkline } from '../components/charts';

export default function UsageCost({ logs, loadLogs }) {
  const [q, setQ] = useState('');
  const num = v => Number(v) || 0;
  const totalTokens = logs.reduce((a, l) => a + num(l.tokens), 0);
  const totalCost = logs.reduce((a, l) => a + num(l.estimated_cost), 0);

  const byProvider = useMemo(() => {
    const m = {};
    logs.forEach(l => {
      const p = l.provider || 'Unknown';
      m[p] = m[p] || { calls: 0, tokens: 0, cost: 0 };
      m[p].calls++; m[p].tokens += num(l.tokens); m[p].cost += num(l.estimated_cost);
    });
    return m;
  }, [logs]);

  const palette = ['var(--blue)', 'var(--violet)', 'var(--teal)', 'var(--amber)', 'var(--pink)'];
  const providers = Object.entries(byProvider);
  const filtered = logs.filter(l => !q || JSON.stringify(l).toLowerCase().includes(q.toLowerCase()));
  const tokenSeries = [...logs].reverse().map(l => num(l.tokens));
  const costSeries = [...logs].reverse().map(l => num(l.estimated_cost));

  const statusTone = s => {
    const v = String(s || '').toLowerCase();
    return v.match(/success|ok|completed/) ? 'green' : v.match(/fail|error/) ? 'red' : 'slate';
  };

  return (
    <div className="page">
      <section className="kpi-grid">
        <KPI label="Total AI calls" value={logs.length} icon={Activity} tone="blue" spark={<Sparkline data={tokenSeries.slice(-20)} color="var(--blue)" />} />
        <KPI label="Tokens used (est.)" value={totalTokens} icon={Layers} tone="violet" spark={<Sparkline data={tokenSeries.slice(-20)} color="var(--violet)" />} />
        <KPI label="Estimated cost (USD)" value={Number(totalCost.toFixed(6))} icon={Coins} tone="amber" spark={<Sparkline data={costSeries.slice(-20)} color="var(--amber)" />} />
        <KPI label="Providers used" value={providers.length} icon={Cpu} tone="green" />
      </section>

      <div className="notice">Cost and token values are approximate estimates from the backend implementation, not provider billing statements.</div>

      <div className="grid g-2">
        <Card title="Calls by provider">
          {providers.length === 0 ? <p className="muted center">No data</p> :
            <Donut centerLabel="Calls" segments={providers.map(([label, v], i) => ({ label, value: v.calls, color: palette[i % palette.length] }))} />}
        </Card>
        <Card title="Token usage by provider">
          <HBars items={providers.map(([label, v], i) => ({ label, value: v.tokens, color: palette[i % palette.length] }))} format={v => v.toLocaleString()} />
          <h4 className="sub">Cost by provider</h4>
          <HBars items={providers.map(([label, v], i) => ({ label, value: v.cost, color: palette[i % palette.length] }))} format={v => '$' + v.toFixed(6)} />
        </Card>
      </div>

      <Card title="Provider call log" subtitle={`${filtered.length} records`}
        actions={<>
          <div className="search-box sm"><Search size={14} /><input placeholder="Filter…" value={q} onChange={e => setQ(e.target.value)} /></div>
          <button className="btn secondary" onClick={loadLogs}><RefreshCw size={14} /> Refresh</button>
        </>} pad={false}>
        {filtered.length === 0 ? <Empty icon={Activity} title="No provider logs" text="Check the backend /api/logs response." /> :
          <div className="tablewrap">
            <table className="data">
              <thead><tr><th>ID</th><th>Ticket</th><th>Provider</th><th>Stage</th><th>Tokens</th><th>Cost</th><th>Status</th><th>Time</th></tr></thead>
              <tbody>
                {filtered.map((l, i) => (
                  <tr key={l.id || i}>
                    <td>#{l.id}</td>
                    <td className="ticket-id">{l.ticket_id ? `#${l.ticket_id}` : '—'}</td>
                    <td><Badge tone="blue">{l.provider || '—'}</Badge></td>
                    <td>{l.stage || '—'}</td>
                    <td>{num(l.tokens).toLocaleString()}</td>
                    <td>${num(l.estimated_cost).toFixed(6)}</td>
                    <td><Badge tone={statusTone(l.status)}>{l.status || '—'}</Badge></td>
                    <td className="muted-cell">{l.created_at || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
      </Card>
    </div>
  );
}
