import React, { useEffect, useRef, useState } from 'react';
import { X, ChevronUp, ChevronDown } from 'lucide-react';

export const PRIORITY_COLOR = { High: 'var(--red)', Medium: 'var(--amber)', Low: 'var(--green)' };
export const SENTIMENT_COLOR = { Negative: 'var(--red)', Neutral: 'var(--slate)', Positive: 'var(--green)' };
export const STATUS_COLOR = { Open: 'var(--blue)', 'In Progress': 'var(--amber)', Resolved: 'var(--green)', Closed: 'var(--slate)' };
export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export function Badge({ tone = 'slate', children, dot }) {
  return <span className={`badge ${tone}`}>{dot && <i />}{children}</span>;
}

export const priorityTone = p => ({ High: 'red', Medium: 'amber', Low: 'green' }[p] || 'slate');
export const statusTone = s => ({ Open: 'blue', 'In Progress': 'amber', Resolved: 'green', Closed: 'slate' }[s] || 'slate');
export const sentimentTone = s => ({ Negative: 'red', Neutral: 'slate', Positive: 'green' }[s] || 'slate');

export function Card({ title, subtitle, actions, children, className = '', pad = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-head">
          <div>
            {title && <h3>{title}</h3>}
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </div>
      )}
      <div className={pad ? 'card-body' : ''}>{children}</div>
    </section>
  );
}

export function KPI({ label, value, icon: Icon, tone = 'blue', spark, delta, hint }) {
  return (
    <article className={`kpi ${tone}`}>
      <div className="kpi-top">
        <span className="kpi-icon">{Icon && <Icon size={18} />}</span>
        {delta != null && <span className={`delta ${delta >= 0 ? 'up' : 'down'}`}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}%</span>}
      </div>
      <h2><AnimatedNumber value={value} /></h2>
      <small>{label}</small>
      {hint && <em className="kpi-hint">{hint}</em>}
      {spark && <div className="kpi-spark">{spark}</div>}
    </article>
  );
}

export function AnimatedNumber({ value }) {
  const num = typeof value === 'number' ? value : null;
  const [shown, setShown] = useState(num ?? 0);
  const ref = useRef(0);

  useEffect(() => {
    if (num === null) return;
    const from = ref.current, to = num, start = performance.now();
    let raf;
    const tick = now => {
      const p = Math.min(1, (now - start) / 600);
      const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick); else ref.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [num]);

  if (num === null) return <>{value ?? 0}</>;
  const isInt = Number.isInteger(num);
  return <>{isInt ? Math.round(shown) : shown.toFixed(4)}</>;
}

export function Skeleton({ h = 16, w = '100%', r = 8 }) {
  return <div className="skeleton" style={{ height: h, width: w, borderRadius: r }} />;
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      {Icon && <div className="empty-icon"><Icon size={26} /></div>}
      <strong>{title}</strong>
      {text && <p className="muted">{text}</p>}
      {action}
    </div>
  );
}

export function Avatar({ name = '?', size = 32 }) {
  const initials = name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${hue} 65% 50%)` }}>
      {initials}
    </span>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(t => (
        <button key={t.value} role="tab" aria-selected={value === t.value}
          className={value === t.value ? 'tab active' : 'tab'} onClick={() => onChange(t.value)}>
          {t.label}{t.count != null && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Drawer({ open, onClose, title, children, footer }) {
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose();
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      <div className={open ? 'scrim show' : 'scrim'} onClick={onClose} />
      <aside className={open ? 'drawer open' : 'drawer'} aria-hidden={!open}>
        <header>
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="drawer-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </aside>
    </>
  );
}

export function Toasts({ items, dismiss }) {
  return (
    <div className="toasts">
      {items.map(t => (
        <div key={t.id} className={`toast ${t.tone}`} onClick={() => dismiss(t.id)}>
          <strong>{t.title}</strong>
          {t.text && <span>{t.text}</span>}
        </div>
      ))}
    </div>
  );
}

export function SortHead({ label, field, sort, setSort }) {
  const active = sort.field === field;
  return (
    <th className="sortable" onClick={() => setSort({ field, dir: active && sort.dir === 'asc' ? 'desc' : 'asc' })}>
      {label}
      <span className={active ? 'sort on' : 'sort'}>
        {active && sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </span>
    </th>
  );
}
