import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Input } from '@/components/ui/input';
import { OAuthButtons } from '@/components/auth/OAuthButtons';
import { useAuthStore } from '@/stores/useAuthStore';
import { SITE_CONFIG } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function RegisterPage() {
  useDocumentTitle('Create Account | DockerLearn', 'Create a DockerLearn account to sync progress.', { noIndex: true });
  const navigate = useNavigate();
  const { configured, user, loading, signUpWithEmail } = useAuthStore();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);

  if (user) {
    return <Navigate to="/profile" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (displayName.trim().length < 2) {
      setFormError('Display name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    const res = await signUpWithEmail({
      displayName: displayName.trim(),
      email: email.trim(),
      password,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Could not create account.');
      return;
    }
    if (res.needsEmailConfirm) {
      setConfirmSent(true);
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
            Create your learning account
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Sync your completed lessons, unlock verified Docker badges, and customize your
            shareable engineering card.
          </p>
        </div>

        {!configured && (
          <div className="flex items-start gap-3 rounded-2xl bg-warning-subtle p-4 text-sm text-foreground">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
            <div>
              Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code className="font-mono">.env.local</code> to enable account creation.
            </div>
          </div>
        )}

        {confirmSent ? (
          <div className="space-y-4 rounded-2xl bg-success-subtle p-6">
            <div className="flex items-center gap-2 font-display text-lg font-bold text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Check your email inbox</span>
            </div>
            <p className="text-sm leading-relaxed text-foreground">
              We sent a confirmation link to <strong>{email}</strong>. Open that link to verify your
              address and finish signing in.
            </p>
            <Link to="/login" className="inline-flex text-sm font-semibold text-brand hover:underline">
              Return to sign in
            </Link>
          </div>
        ) : (
          <>
            <OAuthButtons mode="signup" />

            <div className="flex items-center gap-3 text-[13px] text-muted-foreground">
              <span className="h-px flex-1 bg-border/60" />
              <span>or register with email</span>
              <span className="h-px flex-1 bg-border/60" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-name" className="block text-sm font-medium text-foreground">
                  Display name
                </label>
                <Input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="block text-sm font-medium text-foreground">
                  Email address
                </label>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="block text-sm font-medium text-foreground">
                  Password (min. 8 characters)
                </label>
                <Input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-confirm" className="block text-sm font-medium text-foreground">
                  Confirm password
                </label>
                <Input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
                <span>{loading ? 'Creating account...' : 'Create account'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </>
        )}

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </PageContainer>
  );
}
