import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ResetPasswordPage() {
  useDocumentTitle('Set New Password | DockerLearn', 'Update your DockerLearn account password.', { noIndex: true });
  const navigate = useNavigate();
  const { configured, loading, updatePassword } = useAuthStore();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const res = await updatePassword(password);
    if (!res.ok) {
      setError(res.error ?? 'Could not update password. Try requesting a fresh link.');
      return;
    }
    setDone(true);
    setTimeout(() => navigate('/profile'), 1500);
  };

  return (
    <PageContainer className="py-14 sm:py-20">
      <div className="mx-auto max-w-md space-y-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          Set a new password
        </h1>

        {done ? (
          <div className="space-y-2 rounded-2xl bg-success-subtle p-6">
            <div className="flex items-center gap-2 font-display text-lg font-bold text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>Password updated</span>
            </div>
            <p className="text-sm text-foreground">
              Redirecting you to your profile...{' '}
              <Link to="/profile" className="font-semibold text-brand hover:underline">
                Go now
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new-pw" className="block text-sm font-medium text-foreground">
                New password
              </label>
              <Input
                id="new-pw"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirm-pw" className="block text-sm font-medium text-foreground">
                Confirm password
              </label>
              <Input
                id="confirm-pw"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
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
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </PageContainer>
  );
}
