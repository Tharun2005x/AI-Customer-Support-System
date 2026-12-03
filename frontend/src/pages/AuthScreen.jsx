import React, { useState } from 'react';
import { Sparkles, Mail, Lock, User, ShieldCheck, Zap, GitCompare, Eye, EyeOff } from 'lucide-react';

export default function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      if (mode === 'register') await onRegister(name, email, password);
      else await onLogin(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const features = [
    { icon: Zap, title: 'Instant AI triage', text: 'Category, priority and sentiment in seconds.' },
    { icon: GitCompare, title: 'Dual-model verification', text: 'A second model cross-checks every analysis.' },
    { icon: ShieldCheck, title: 'Human-in-the-loop', text: 'Risky actions need approval and are fully audited.' }
  ];

  return (
    <div className="auth-screen">
      <div className="auth-hero">
        <div className="orb o1" /><div className="orb o2" /><div className="orb o3" />
        <div className="brand light"><span className="brand-mark"><Sparkles size={18} /></span> SupportIQ</div>
        <h1>Resolve customer issues <em>faster</em> with AI you can trust.</h1>
        <p>One workspace for ticket intelligence, multi-model verification, cost control and audit trails.</p>
        <ul className="feature-list">
          {features.map(f => (
            <li key={f.title}>
              <span><f.icon size={18} /></span>
              <div><strong>{f.title}</strong><small>{f.text}</small></div>
            </li>
          ))}
        </ul>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="muted">
            {mode === 'login' ? 'Sign in to access your support workspace.' : 'Register to start using SupportIQ.'}
          </p>

          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && (
              <label className="field">
                <span>Full name</span>
                <div className="input-icon"><User size={16} />
                  <input required minLength="2" maxLength="100" value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" />
                </div>
              </label>
            )}

            <label className="field">
              <span>Email address</span>
              <div className="input-icon"><Mail size={16} />
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
              </div>
            </label>

            <label className="field">
              <span>Password</span>
              <div className="input-icon"><Lock size={16} />
                <input type={show ? 'text' : 'password'} required minLength="8" value={password}
                  onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" />
                <button type="button" className="eye" onClick={() => setShow(!show)} aria-label="Toggle password visibility">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && <div className="alert error" role="alert">{error}</div>}

            <button type="submit" className="btn primary lg" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
