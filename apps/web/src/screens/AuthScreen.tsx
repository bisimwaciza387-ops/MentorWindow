import { FormEvent, useState } from 'react';
import { api, Role, saveSession } from '../api';

interface AuthScreenProps {
  onSuccess: () => void;
}

const demoAccounts: Record<Role, { email: string; password: string }> = {
  learner: { email: 'learner.seed@mentorwindow.test', password: 'MentorWindowSeedLearner2027!' },
  tutor: { email: 'tutor.seed@mentorwindow.test', password: 'MentorWindowSeedTutor2027!' },
};

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('learner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const session = mode === 'login'
        ? await api.login({ email, password })
        : await api.register({ name, email, password, role });
      saveSession(session);
      onSuccess();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in. Try again.');
    } finally {
      setLoading(false);
    }
  }

  function useDemo(accountRole: Role) {
    const account = demoAccounts[accountRole];
    setRole(accountRole);
    setEmail(account.email);
    setPassword(account.password);
    setMode('login');
    setError('');
  }

  return (
    <section className="auth-layout">
      <div className="auth-intro">
        <p className="eyebrow">Skills grow together</p>
        <h1>Make time for practical learning.</h1>
        <p className="muted">Find a peer tutor, book a focused session, and build skills you can use at work.</p>
        <div className="demo-box">
          <strong>Try a demo account</strong>
          <p>These invented accounts are created by the API seed script.</p>
          <div className="button-row">
            <button className="button button-quiet" type="button" onClick={() => useDemo('learner')}>Fill learner</button>
            <button className="button button-quiet" type="button" onClick={() => useDemo('tutor')}>Fill tutor</button>
          </div>
        </div>
      </div>
      <div className="panel auth-panel">
        <div className="segmented" role="tablist" aria-label="Account action">
          <button className={mode === 'login' ? 'selected' : ''} type="button" onClick={() => { setMode('login'); setError(''); }}>Log in</button>
          <button className={mode === 'register' ? 'selected' : ''} type="button" onClick={() => { setMode('register'); setError(''); }}>Create account</button>
        </div>
        <h2>{mode === 'login' ? 'Welcome back' : 'Join MentorWindow'}</h2>
        <p className="muted">{mode === 'login' ? 'Sign in to manage your learning sessions.' : 'Choose how you want to take part.'}</p>
        <form className="form-stack" onSubmit={submit}>
          {mode === 'register' && <label>Name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={100} required /></label>}
          <label>Email<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>
          {mode === 'register' && <label>Account type<select value={role} onChange={(event) => setRole(event.target.value as Role)}><option value="learner">Learner</option><option value="tutor">Tutor</option></select></label>}
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          <button className="button button-primary button-full" type="submit" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>
      </div>
    </section>
  );
}
