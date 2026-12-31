import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import { AllocationPreview } from '../components/Previews.jsx';
import { useAuth } from '../utils/auth.jsx';

export default function LoginPage() {
  const { signIn, expired } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const fields = Object.fromEntries(new FormData(event.target));
      await signIn(registering ? '/auth/register' : '/auth/login', fields);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <section className="pitch">
        <Logo />
        <h2>Watch memory being managed.</h2>
        <p>Run an allocation, translation or page replacement workload and step through every decision the system makes.</p>
        <AllocationPreview />
      </section>
      <form className="glass" onSubmit={submit}>
        <h1>{registering ? 'Create an account' : 'Log in'}</h1>
        {expired && !error && <p className="notice">Your session expired. Log in to continue.</p>}

        {registering && (
          <label>
            Name
            <input name="name" autoComplete="name" maxLength={100} required />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={registering ? 'new-password' : 'current-password'}
            minLength={registering ? 8 : undefined}
            maxLength={72}
            required
          />
          {registering && <small>At least 8 characters</small>}
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}
        </button>
        <p className="switch">
          {registering ? 'Already have an account?' : 'New to MemLab?'}{' '}
          <button
            type="button"
            className="small"
            onClick={() => {
              setRegistering(!registering);
              setError('');
            }}
          >
            {registering ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </form>
    </main>
  );
}
