import React, { useState } from 'react';
import { Sparkles, Cpu, Zap, Bot, Brain, CheckCircle2, Copy, AlertTriangle, ShieldCheck, Send } from 'lucide-react';
import { Card, Badge, priorityTone, sentimentTone } from '../components/ui';
import { Ring } from '../components/charts';
import { countTokens, MAX_COMPLAINT_TOKENS, req } from '../api';

const MODELS = [
  { value: 'Auto', label: 'Auto', desc: 'Best available provider', icon: Cpu },
  { value: 'Gemini', label: 'Gemini', desc: 'Google AI', icon: Sparkles },
  { value: 'Groq', label: 'Groq', desc: 'Ultra-fast inference', icon: Zap },
  { value: 'OpenAI', label: 'OpenAI', desc: 'GPT models', icon: Brain }
];

const SAMPLES = [
  { name: 'Delayed order', text: 'My order ORD-1001 was supposed to arrive last week and still has not shipped. Please update me.' },
  { name: 'Refund request', text: 'I received a damaged laptop and want a full refund immediately. This is unacceptable.' },
  { name: 'Login issue', text: 'I cannot log in to my account after the password reset. The reset link says expired.' }
];

const empty = { customer_name: '', email: '', order_id: '', complaint: '', selected_model: 'Auto' };

export default function CreateTicket({ refresh, toast, setError }) {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const tokens = countTokens(form.complaint);
  const exceeded = tokens > MAX_COMPLAINT_TOKENS;
  const pct = Math.min(100, (tokens / MAX_COMPLAINT_TOKENS) * 100);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setError(''); setResult(null);
    if (exceeded) {
      setError(`Complaint exceeds the ${MAX_COMPLAINT_TOKENS}-token limit (≈${tokens} tokens). Please shorten it.`);
      return;
    }
    setBusy(true);
    try {
      const data = await req('/api/tickets', {
        method: 'POST',
        body: JSON.stringify({ ...form, max_input_tokens: 8000, max_output_tokens: 1000 })
      });
      setResult({ ...data, frontend_usage: { selected_model: form.selected_model, complaint_tokens: tokens, max_complaint_tokens: MAX_COMPLAINT_TOKENS } });
      setForm(empty);
      toast('Ticket created', `Ticket #${data.ticket_id} analysed by AI`, 'success');
      await refresh();
    } catch (err) {
      setError(err.message);
      toast('Could not create ticket', err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const a = result?.analysis;
  const agreement = result?.verification?.agreement;

  return (
    <div className="page">
      <div className="grid g-3-2">
        <Card title="Submit a customer complaint" subtitle="AI will classify, prioritise and draft a response"
          actions={<Badge tone="violet"><Sparkles size={12} /> AI powered</Badge>}>
          <form onSubmit={submit} className="form">
            <div className="form-grid">
              <label className="field">
                <span>Customer name</span>
                <input required minLength="2" placeholder="Enter customer name" value={form.customer_name} onChange={e => set('customer_name', e.target.value)} />
              </label>
              <label className="field">
                <span>Email address</span>
                <input type="email" required placeholder="customer@example.com" value={form.email} onChange={e => set('email', e.target.value)} />
              </label>
              <label className="field full">
                <span>Order ID <em>(optional)</em></span>
                <input placeholder="e.g. ORD-2026-1001" value={form.order_id} onChange={e => set('order_id', e.target.value)} />
              </label>

              <div className="field full">
                <div className="field-row">
                  <span>Complaint description</span>
                  <div className="samples">
                    {SAMPLES.map(s => <button type="button" key={s.name} className="chip-btn" onClick={() => set('complaint', s.text)}>{s.name}</button>)}
                  </div>
                </div>
                <textarea required minLength="10" rows="6" placeholder="Describe the customer's issue…"
                  value={form.complaint} onChange={e => set('complaint', e.target.value)} aria-invalid={exceeded} />
                <div className="token-meter">
                  <div className="track"><div className={exceeded ? 'fill over' : 'fill'} style={{ width: `${pct}%` }} /></div>
                  <span className={exceeded ? 'over' : ''}>{tokens} / {MAX_COMPLAINT_TOKENS} tokens</span>
                </div>
                {exceeded && <div className="alert error"><AlertTriangle size={14} /> Complaint is too long (≈{tokens} tokens). Maximum is {MAX_COMPLAINT_TOKENS}.</div>}
              </div>

              <div className="field full">
                <span>AI model</span>
                <div className="model-grid">
                  {MODELS.map(m => (
                    <button type="button" key={m.value}
                      className={form.selected_model === m.value ? 'model-card active' : 'model-card'}
                      onClick={() => set('selected_model', m.value)}>
                      <m.icon size={18} />
                      <strong>{m.label}</strong>
                      <small>{m.desc}</small>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button className="btn primary lg" disabled={busy || exceeded}>
              {busy ? <><span className="spinner" /> Analysing complaint…</> : <><Send size={16} /> Analyse &amp; create ticket</>}
            </button>
          </form>
        </Card>

        <div className="stack">
          <Card title="Live preview" subtitle="How the AI sees this input">
            <div className="preview">
              <Ring value={tokens} max={MAX_COMPLAINT_TOKENS} size={92} color={exceeded ? 'var(--red)' : 'var(--accent)'} label={tokens} />
              <ul>
                <li><span>Customer</span><b>{form.customer_name || '—'}</b></li>
                <li><span>Order</span><b>{form.order_id || '—'}</b></li>
                <li><span>Model</span><b>{form.selected_model}</b></li>
                <li><span>Characters</span><b>{form.complaint.length}</b></li>
              </ul>
            </div>
          </Card>

          <Card title="Pipeline">
            <ol className="steps">
              <li className={busy ? 'done' : ''}><i>1</i> Input validation</li>
              <li className={busy ? 'active' : ''}><i>2</i> Primary AI analysis</li>
              <li><i>3</i> Independent verification</li>
              <li><i>4</i> Business-rule checks</li>
              <li><i>5</i> Save &amp; audit</li>
            </ol>
          </Card>
        </div>
      </div>

      {result && (
        <Card className="result-card" title={`Ticket #${result.ticket_id} created`} subtitle="AI analysis completed"
          actions={<CheckCircle2 color="var(--green)" />}>
          <div className="chips">
            {a?.category && <Badge tone="blue">{a.category}</Badge>}
            {a?.priority && <Badge tone={priorityTone(a.priority)} dot>{a.priority} priority</Badge>}
            {a?.sentiment && <Badge tone={sentimentTone(a.sentiment)}>{a.sentiment}</Badge>}
            <Badge tone={agreement === true ? 'green' : agreement === false ? 'amber' : 'slate'}>
              <ShieldCheck size={12} /> {agreement === true ? 'Models agree' : agreement === false ? 'Review needed' : 'Verification unavailable'}
            </Badge>
          </div>

          <div className="grid g-2">
            <div className="callout">
              <h4>AI summary</h4>
              <p>{a?.summary}</p>
            </div>
            <div className="callout accent">
              <div className="callout-head">
                <h4><Bot size={14} /> Suggested response</h4>
                <button className="icon-btn" title="Copy" onClick={() => { navigator.clipboard?.writeText(a?.suggested_response || ''); toast('Copied', 'Response copied to clipboard', 'success'); }}><Copy size={14} /></button>
              </div>
              <p>{a?.suggested_response}</p>
            </div>
          </div>

          <div className="meta-row">
            <div><small>Selected model</small><b>{result.frontend_usage?.selected_model}</b></div>
            <div><small>Provider used</small><b>{a?.provider || result.provider || '—'}</b></div>
            <div><small>Mode</small><b>{a?.mode || result.mode || '—'}</b></div>
            <div><small>Complaint tokens</small><b>{result.frontend_usage?.complaint_tokens} / {result.frontend_usage?.max_complaint_tokens}</b></div>
          </div>
        </Card>
      )}
    </div>
  );
}
