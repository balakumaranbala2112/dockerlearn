import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ForgotPasswordPage() {
  useDocumentTitle('Reset Password | DockerLearn', 'Request a DockerLearn password reset link.', { noIndex: true });
  const { configured, loading, requestPasswordReset } = useAuthStore();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await requestPasswordReset(email.trim());
    if (!res.ok) {
      setError(res.error ?? 'Could not send reset email.');
      return;
    }
    setSent(true);
  };

  return (
    <PageContainer className="py-14 sm:py-20">
      <div className="mx-auto max-w-md space-y-6">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>

        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            Forgot password
          </h1>
          <p className="text-sm text-muted-foreground">
            Enter your account email and we will send a secure password reset link via Supabase Auth.
          </p>
        </div>

        {sent ? (
          <div className="space-y-3 rounded-2xl bg-success-subtle p-6">
            <div className="flex items-center gap-2 font-display text-lg font-bold text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Reset link sent</span>
            </div>
            <p className="text-sm text-foreground">
              Check <strong>{email}</strong> for a link to set a new password.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="block text-sm font-medium text-foreground">
                Email address
              </label>
              <Input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-danger-subtle p-3 text-sm text-danger">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!configured || loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Sending...' : 'Send reset link'}</span>
            </button>
          </form>
        )}
      </div>
    </PageContainer>
  );
}
