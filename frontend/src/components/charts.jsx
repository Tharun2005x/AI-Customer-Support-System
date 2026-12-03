import React, { useState } from 'react';

// ---------- Sparkline ----------
export function Sparkline({ data = [], color = 'var(--accent)', height = 36, width = 110 }) {
  const pts = data.length > 1 ? data : [0, 0];
  const max = Math.max(1, ...pts);
  const step = width / (pts.length - 1);
  const y = v => height - 4 - (v / max) * (height - 8);
  const line = pts.map((v, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const id = 'sg' + Math.abs(color.split('').reduce((a, c) => a + c.charCodeAt(0), 0));
  return (
    <svg className="spark" viewBox={`0 0 ${width} ${height}`} width={width} height={height} preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- Donut ----------
export function Donut({ segments = [], size = 170, thickness = 20, centerLabel, centerValue }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const [hover, setHover] = useState(null);

  return (
    <div className="donut-wrap">
      <div className="donut" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={thickness} />
          {total > 0 && segments.map((s, i) => {
            const len = (s.value / total) * c;
            const el = (
              <circle
                key={s.label}
                cx={size / 2} cy={size / 2} r={r}
                fill="none" stroke={s.color}
                strokeWidth={hover === i ? thickness + 4 : thickness}
                strokeDasharray={`${Math.max(0, len - 3)} ${c - Math.max(0, len - 3)}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                style={{ transition: 'stroke-width .2s' }}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
              />
            );
            offset += len;
            return el;
          })}
        </svg>
        <div className="donut-center">
          <strong>{hover !== null ? segments[hover].value : centerValue ?? total}</strong>
          <span>{hover !== null ? segments[hover].label : centerLabel ?? 'Total'}</span>
        </div>
      </div>
      <ul className="legend">
        {segments.map((s, i) => (
          <li key={s.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <i style={{ background: s.color }} />
            <span>{s.label}</span>
            <b>{s.value}</b>
            <em>{total ? Math.round((s.value / total) * 100) : 0}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Area / line chart ----------
export function AreaChart({ labels = [], series = [], height = 220 }) {
  const W = 640, H = height, P = { l: 34, r: 12, t: 12, b: 26 };
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap(s => s.data));
  const niceMax = Math.ceil(max / 4) * 4 || 4;
  const x = i => P.l + (n <= 1 ? 0 : (i * (W - P.l - P.r)) / (n - 1));
  const y = v => P.t + (1 - v / niceMax) * (H - P.t - P.b);
  const [hover, setHover] = useState(null);

  function smooth(data) {
    if (!data.length) return '';
    return data.map((v, i) => {
      if (i === 0) return `M${x(0)},${y(v)}`;
      const px = x(i - 1), py = y(data[i - 1]), cx = (px + x(i)) / 2;
      return `C${cx},${py} ${cx},${y(v)} ${x(i)},${y(v)}`;
    }).join(' ');
  }

  return (
    <div className="chart-box">
      <svg viewBox={`0 0 ${W} ${H}`} className="area-chart" onMouseLeave={() => setHover(null)}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`ag${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity=".3" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {[0, 1, 2, 3, 4].map(g => {
          const v = (niceMax / 4) * g;
          return (
            <g key={g}>
              <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray="3 4" />
              <text x={P.l - 8} y={y(v) + 4} textAnchor="end" className="axis">{Math.round(v)}</text>
            </g>
          );
        })}
        {labels.map((l, i) => (
          (n <= 8 || i % Math.ceil(n / 8) === 0) &&
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" className="axis">{l}</text>
        ))}
        {series.map((s, i) => (
          <g key={i}>
            <path d={`${smooth(s.data)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#ag${i})`} />
            <path d={smooth(s.data)} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ))}
        {labels.map((_, i) => (
          <rect key={i} x={x(i) - (W / n) / 2} y={0} width={W / n} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={H - P.b} stroke="var(--accent)" strokeOpacity=".4" />
            {series.map((s, i) => <circle key={i} cx={x(hover)} cy={y(s.data[hover])} r="4.5" fill="var(--surface)" stroke={s.color} strokeWidth="2.5" />)}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <b>{labels[hover]}</b>
          {series.map(s => <div key={s.name}><i style={{ background: s.color }} />{s.name}: <strong>{s.data[hover]}</strong></div>)}
        </div>
      )}
      <div className="chart-legend">
        {series.map(s => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}
      </div>
    </div>
  );
}

// ---------- Horizontal bars ----------
export function HBars({ items = [], format = v => v }) {
  const max = Math.max(1, ...items.map(i => i.value));
  return (
    <div className="hbars">
      {items.length === 0 && <p className="muted center">No data yet</p>}
      {items.map(it => (
        <div className="hbar" key={it.label}>
          <div className="hbar-top"><span>{it.label}</span><b>{format(it.value)}</b></div>
          <div className="track"><div className="fill" style={{ width: `${(it.value / max) * 100}%`, background: it.color || 'var(--accent)' }} /></div>
        </div>
      ))}
    </div>
  );
}

// ---------- Vertical bars ----------
export function VBars({ items = [], height = 180 }) {
  const max = Math.max(1, ...items.map(i => i.value));
  return (
    <div className="vbars" style={{ height }}>
      {items.map(it => (
        <div className="vbar" key={it.label} title={`${it.label}: ${it.value}`}>
          <span className="vbar-val">{it.value}</span>
          <div className="vbar-col"><div style={{ height: `${(it.value / max) * 100}%`, background: it.color || 'var(--accent)' }} /></div>
          <span className="vbar-label">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

// ---------- Ring gauge ----------
export function Ring({ value = 0, max = 100, size = 84, stroke = 9, color = 'var(--accent)', label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, value / (max || 1));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${c * pct} ${c}`} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dasharray .4s' }} />
      </svg>
      <span>{label ?? `${Math.round(pct * 100)}%`}</span>
    </div>
  );
}
