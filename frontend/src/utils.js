import { parseDate } from './api';

export function lastNDays(tickets, n = 14) {
  const days = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now); d.setDate(now.getDate() - i); d.setHours(0, 0, 0, 0);
    days.push(d);
  }
  const key = d => d.toISOString().slice(0, 10);
  const map = Object.fromEntries(days.map(d => [key(d), { total: 0, high: 0, resolved: 0 }]));
  tickets.forEach(t => {
    const d = parseDate(t.created_at); if (!d) return;
    d.setHours(0, 0, 0, 0);
    const b = map[key(d)]; if (!b) return;
    b.total++;
    if (t.priority === 'High') b.high++;
    if (t.status === 'Resolved' || t.status === 'Closed') b.resolved++;
  });
  return {
    labels: days.map(d => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
    total: days.map(d => map[key(d)].total),
    high: days.map(d => map[key(d)].high),
    resolved: days.map(d => map[key(d)].resolved)
  };
}

export function countBy(list, field) {
  const out = {};
  list.forEach(x => { const k = x[field] || 'Unknown'; out[k] = (out[k] || 0) + 1; });
  return out;
}

export const needsReview = t => t.human_review_required === 1 || t.human_review_required === true;
export const isVerified = t => t.verified === 1 || t.verified === true;
