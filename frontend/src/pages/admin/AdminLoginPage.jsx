import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Flame, Lock, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/admin/overview', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please verify your admin credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-charcoal-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-gold-400/20 bg-charcoal-900 p-8 shadow-2xl">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-stonecream-400 hover:text-saffron-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Restaurant Website
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-saffron-500/20 text-saffron-400">
            <Flame className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-semibold text-stonecream-100">
              Owner Portal
            </h1>
            <p className="text-xs text-gold-300">SAFFRON &amp; STONE Administration</p>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3.5 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
              Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@saffronandstone.demo"
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-950 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-stonecream-300">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-charcoal-700 bg-charcoal-950 px-3.5 py-2.5 text-sm text-stonecream-100 focus:border-saffron-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-saffron-500 to-terracotta-500 py-3 text-sm font-semibold text-charcoal-950 transition hover:brightness-110 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'Signing In...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <p className="mt-6 rounded-xl border border-charcoal-800 bg-charcoal-950/60 p-3 text-[11px] leading-relaxed text-stonecream-400">
          Admin accounts are provisioned securely via <code className="text-gold-300">ADMIN_SEED_EMAIL</code> and <code className="text-gold-300">ADMIN_SEED_PASSWORD</code> environment variables on the backend.
        </p>
      </div>
    </div>
  );
}
