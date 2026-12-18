import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Input } from '@/components/ui/input';
import { OAuthButtons } from '@/components/auth/OAuthButtons';
import { useAuthStore } from '@/stores/useAuthStore';
import { SITE_CONFIG } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function LoginPage() {
  useDocumentTitle('Sign In | DockerLearn', 'Sign in to sync your DockerLearn progress.', { noIndex: true });
  const navigate = useNavigate();
  const { configured, user, loading, signInWithEmail } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (user) {
    return <Navigate to="/profile" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Enter your email and password.');
      return;
    }
    const res = await signInWithEmail(email.trim(), password);
    if (!res.ok) {
      setFormError(res.error ?? 'Unable to sign in. Check your credentials.');
      return;
    }
    navigate('/profile');
  };

  return (
    <PageContainer className="py-14 sm:py-20">
      <div className="mx-auto max-w-md space-y-8">
        <div className="space-y-2">
          <p className="font-mono text-[13px] font-semibold uppercase tracking-widest text-brand">
            {SITE_CONFIG.name} Account
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            Sign in to sync your progress
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Save completed lessons, installation guides, project progress, and achievement badges
            across devices. Reading without signing in always stays open.
          </p>
        </div>

        {!configured && (
          <div className="flex items-start gap-3 rounded-2xl bg-warning-subtle p-4 text-sm text-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              Supabase credentials (<code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>) are not configured in{' '}
              <code className="font-mono">.env.local</code> yet. Anonymous learning continues locally
              in your browser.
            </div>
          </div>
        )}

        <OAuthButtons mode="signin" />

        <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
          <span className="h-px flex-1 bg-border/60" />
          <span>or sign in with email</span>
          <span className="h-px flex-1 bg-border/60" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-medium text-foreground">
              Email address
            </label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-foreground">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-[13px] font-medium text-brand hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {formError && (
            <p role="alert" className="rounded-xl bg-danger-subtle p-3 text-sm text-danger">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={!configured || loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          New to DockerLearn?{' '}
          <Link to="/register" className="font-semibold text-brand hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </PageContainer>
  );
}
