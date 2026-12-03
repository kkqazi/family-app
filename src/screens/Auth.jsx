import React, { useState } from 'react';
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile } from 'firebase/auth';
import { auth } from '../fb.js';
import { isStandalone } from '../util.js';

const nice = e => {
  const c = (e && e.code) || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Email or password not recognised.';
  if (c.includes('email-already-in-use')) return 'That email already has an account — choose “I have an account”.';
  if (c.includes('weak-password')) return 'Password needs at least 6 characters.';
  if (c.includes('invalid-email')) return 'That email address doesn’t look right.';
  if (c.includes('popup')) return 'The Google window was closed or blocked. Try again, or use email.';
  if (c.includes('network')) return 'No internet connection.';
  return 'Something went wrong — please try again.';
};

export default function Auth() {
  const [mode, setMode] = useState('start'); // start | signup | signin
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const invited = (() => { try { return !!localStorage.getItem('fam_join'); } catch (e) { return false; } })();

  async function google() {
    setErr(''); setBusy(true);
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await signInWithPopup(auth, p); }
    catch (e) {
      if (isStandalone() && String(e.code).includes('popup')) { try { await signInWithRedirect(auth, p); return; } catch (e2) { setErr(nice(e2)); } }
      else setErr(nice(e));
    } finally { setBusy(false); }
  }
  async function submit(ev) {
    ev.preventDefault(); setErr(''); setBusy(true);
    try {
      if (mode === 'signup') {
        const c = await createUserWithEmailAndPassword(auth, email.trim(), pw);
        if (name.trim()) await updateProfile(c.user, { displayName: name.trim() });
      } else await signInWithEmailAndPassword(auth, email.trim(), pw);
    } catch (e) { setErr(nice(e)); } finally { setBusy(false); }
  }
  async function reset() {
    if (!email.trim()) { setErr('Type your email first, then tap “Forgot password”.'); return; }
    try { await sendPasswordResetEmail(auth, email.trim()); setMsg('Reset link sent — check your email.'); } catch (e) { setErr(nice(e)); }
  }

  return (
    <div className="auth">
      <div className="hero">
        <img src="/icon-192.png" alt="" className="logo" />
        <h1>Family</h1>
        <p>Birthdays, photos, plans and news — from Toronto to Glasgow, all in one place.</p>
      </div>
      <div className="authcard">
        {invited && mode === 'start' && <div className="okmsg" style={{ marginTop: 0, marginBottom: 14 }}>💌 You’ve been invited to the family app. Sign in once — the family code is already filled in for you.</div>}
        {mode === 'start' && <>
          <button className="btn google" onClick={google} disabled={busy}><GoogleG /> Continue with Google</button>
          <div className="or"><span>or</span></div>
          <button className="btn ghost block" onClick={() => setMode('signup')}>Create an account with email</button>
          <button className="btn link block" onClick={() => setMode('signin')}>I already have an account</button>
        </>}
        {mode !== 'start' && <form onSubmit={submit}>
          <h2>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h2>
          {mode === 'signup' && <><label className="l">Your name</label><input className="f" value={name} onChange={e => setName(e.target.value)} autoComplete="name" required /></>}
          <label className="l">Email</label><input className="f" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
          <label className="l">Password</label><input className="f" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={6} required />
          <button className="btn block" style={{ marginTop: 16 }} disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</button>
          <div className="authlinks">
            <button type="button" className="btn link" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>{mode === 'signup' ? 'I have an account' : 'Create an account'}</button>
            {mode === 'signin' && <button type="button" className="btn link" onClick={reset}>Forgot password</button>}
            <button type="button" className="btn link" onClick={() => setMode('start')}>‹ Back</button>
          </div>
        </form>}
        {err && <div className="err">{err}</div>}
        {msg && <div className="okmsg">{msg}</div>}
      </div>
      <p className="fine">Private to our family — only people with an invite can join.</p>
    </div>
  );
}

function GoogleG() {
  return <svg width="20" height="20" viewBox="0 0 48 48" style={{ marginRight: 10 }}><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>;
}
