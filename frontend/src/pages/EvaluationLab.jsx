import React, { useState } from 'react';
import { FlaskConical, Play, CheckCircle2, XCircle, ChevronDown, ChevronRight, History } from 'lucide-react';
import { Card, Badge, Empty } from '../components/ui';
import { Ring } from '../components/charts';

export default function EvaluationLab({ tests, evaluations, busy, runTests }) {
  const [open, setOpen] = useState({});
  const [filter, setFilter] = useState('all');
  const total = tests?.count ?? tests?.results?.length ?? 0;
  const passed = tests?.passed ?? tests?.results?.filter(r => r.status === 'PASS').length ?? 0;
  const failed = tests?.failed ?? total - passed;
  const rate = total ? Math.round((passed / total) * 100) : 0;
  const rows = (tests?.results || []).filter(r => filter === 'all' || (filter === 'pass' ? r.status === 'PASS' : r.status !== 'PASS'));

  return (
    <div className="page">
      <Card className="lab-hero">
        <div className="lab-row">
          <div className="lab-icon"><FlaskConical size={26} /></div>
          <div className="lab-text">
            <h3>CA4 evaluation lab</h3>
            <p className="muted">Tests input validation, model behaviour, structured output, provider fallback, cost controls and business rules across ten required GenAI scenarios.</p>
          </div>
          <button className="btn primary lg" disabled={busy} onClick={runTests}>
            {busy ? <><span className="spinner" /> Running…</> : <><Play size={16} /> Run all 10 scenarios</>}
          </button>
        </div>
        {busy && <div className="progress"><div /></div>}
      </Card>

      {tests && (
        <div className="grid g-1-3">
          <Card title="Result" className="center-card">
            <Ring value={passed} max={total || 1} size={130} stroke={13} color={failed ? 'var(--amber)' : 'var(--green)'} label={`${rate}%`} />
            <p className="muted center">pass rate</p>
          </Card>
          <div className="mini-kpis">
            <div className="mk"><small>Total scenarios</small><strong>{total}</strong></div>
            <div className="mk green"><small>Passed</small><strong>{passed}</strong></div>
            <div className="mk red"><small>Failed</small><strong>{failed}</strong></div>
          </div>
        </div>
      )}

      {tests?.results?.length > 0 && (
        <Card title="Scenario results" subtitle="Click a row to see expected vs actual"
          actions={
            <div className="seg text">
              {['all', 'pass', 'fail'].map(f => <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f}</button>)}
            </div>
          } pad={false}>
          <ul className="accordion">
            {rows.map((r, i) => (
              <li key={i} className={open[i] ? 'open' : ''}>
                <button onClick={() => setOpen({ ...open, [i]: !open[i] })}>
                  {open[i] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <span className="acc-title">{r.test}</span>
                  <Badge tone={r.status === 'PASS' ? 'green' : 'red'}>
                    {r.status === 'PASS' ? <CheckCircle2 size={12} /> : <XCircle size={12} />} {r.status}
                  </Badge>
                </button>
                {open[i] && (
                  <div className="acc-body">
                    <div><small>Expected</small><p>{r.expected || '—'}</p></div>
                    <div><small>Actual</small><p>{r.actual || r.demonstration || '—'}</p></div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {evaluations.length > 0 && (
        <Card title="Saved evaluation history" subtitle={`${evaluations.length} stored results`} actions={<History size={16} />} pad={false}>
          <div className="tablewrap">
            <table className="data">
              <thead><tr><th>Test</th><th>Result</th><th>Expected</th><th>Actual</th></tr></thead>
              <tbody>
                {evaluations.map((x, i) => (
                  <tr key={x.id || i}>
                    <td><strong>{x.test_name || x.test || '—'}</strong></td>
                    <td><Badge tone={x.passed ? 'green' : 'red'}>{x.passed ? 'PASS' : 'FAIL'}</Badge></td>
                    <td className="wrap-cell">{x.expected || '—'}</td>
                    <td className="wrap-cell">{x.actual || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {!tests && evaluations.length === 0 && (
        <Card><Empty icon={FlaskConical} title="No evaluation results yet" text="Run the evaluation suite to view scenario results and saved history." /></Card>
      )}
    </div>
  );
}
