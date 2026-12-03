export const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
export const MAX_COMPLAINT_TOKENS = 70;

// Approximate token count: 1 token ≈ 4 characters (estimate, not provider-exact).
export function countTokens(value) {
  const text = String(value || '');
  return text.length === 0 ? 0 : Math.ceil(text.length / 4);
}

// Common API request helper. Automatically attaches the JWT token.
export async function req(path, opts = {}) {
  const token = localStorage.getItem('supportiq_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opts.headers
  };

  const r = await fetch(API + path, { ...opts, headers });

  let d = {};
  try { d = await r.json(); } catch { d = {}; }

  if (!r.ok) {
    const detail =
      typeof d.detail === 'string'
        ? d.detail
        : Array.isArray(d.detail)
          ? d.detail.map(x => x.msg || JSON.stringify(x)).join(', ')
          : 'Request failed';
    const error = new Error(detail);
    error.status = r.status;
    throw error;
  }
  return d;
}

export function extractList(data, keys = []) {
  if (Array.isArray(data)) return data;
  for (const key of keys) if (Array.isArray(data?.[key])) return data[key];
  return [];
}

export function parseDate(s) {
  if (!s) return null;
  const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') ? '' : 'Z'));
  return isNaN(d) ? null : d;
}

export function timeAgo(s) {
  const d = parseDate(s);
  if (!d) return '—';
  const sec = Math.max(1, Math.floor((Date.now() - d.getTime()) / 1000));
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

export function downloadCSV(rows, filename = 'tickets.csv') {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [keys.join(','), ...rows.map(r => keys.map(k => esc(r[k])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
