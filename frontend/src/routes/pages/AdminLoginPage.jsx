import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { authService } from '@/services';
import { friendlyAuthError } from '@/utils/authErrors';
import { ROUTES } from '@/routes/routes.config';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AdminLoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(
    location.state?.reason === 'session-expired'
      ? 'Your administrative session expired. Sign in again to continue.'
      : '',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    authService.getCurrentUser()
      .then((user) => {
        if (active && String(user?.role || '').toUpperCase() === 'ADMIN') {
          queryClient.setQueryData(['auth', 'me'], user);
          navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [navigate, queryClient]);

  const updateField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setNotice('');
  };

  const validate = () => {
    const nextErrors = {};
    if (!emailPattern.test(form.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (form.password.length < 6) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setNotice('');
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const user = await authService.login(form.email.trim(), form.password);
      if (String(user?.role || '').toUpperCase() !== 'ADMIN') {
        await authService.logout().catch(() => {});
        queryClient.clear();
        setNotice('This account does not have administrator access. Contact a platform administrator if you believe this is a mistake.');
        return;
      }
      queryClient.clear();
      // Seed the guard with the verified profile so it cannot read a stale empty session.
      queryClient.setQueryData(['auth', 'me'], user);
      navigate(ROUTES.ADMIN_DASHBOARD, { replace: true });
    } catch (error) {
      setNotice(friendlyAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 text-white grid lg:grid-cols-[1fr_480px]">
      <section className="hidden lg:flex flex-col justify-between p-12 xl:p-16 border-r border-white/10">
        <div>
          <div className="inline-flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-white/10 border border-white/10 text-leaf-300">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">GreenRoots</span>
          </div>
        </div>
        <div className="max-w-lg">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-300">Platform administration</p>
          <h1 className="mt-4 text-4xl xl:text-5xl font-extrabold leading-tight">
            Govern the restoration registry with verifiable data.
          </h1>
          <p className="mt-5 text-sm leading-relaxed text-charcoal-300">
            Administrative access covers user roles, the tree registry, adoption records, organization
            approvals, monitoring zones, sensor oversight, and reporting.
          </p>
        </div>
        <p className="text-xs text-charcoal-400">
          Sessions are verified against Firebase Authentication and the platform's server-side role records.
        </p>
      </section>

      <main className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm mx-auto">
          <Link to={ROUTES.HOME} className="inline-flex items-center gap-2 text-xs font-semibold text-charcoal-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Back to public site
          </Link>

          <div className="mt-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-leaf-300">Restricted console</p>
            <h2 className="mt-3 text-2xl font-extrabold">Administrator sign in</h2>
            <p className="mt-2 text-sm text-charcoal-400">
              Use the administrative account issued by the platform owner.
            </p>
          </div>

          {notice && (
            <div role="alert" className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-100">
              {notice}
            </div>
          )}

          <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-semibold text-charcoal-200">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                <input
                  id="admin-email"
                  type="email"
                  value={form.email}
                  onChange={updateField('email')}
                  autoComplete="email"
                  placeholder="admin@organization.org"
                  aria-invalid={errors.email ? 'true' : undefined}
                  aria-describedby={errors.email ? 'admin-email-error' : undefined}
                  disabled={isSubmitting}
                  className={`w-full rounded-xl border bg-white/5 py-3 pl-10 pr-3.5 text-sm text-white placeholder:text-charcoal-500 focus:outline-none focus:ring-2 disabled:opacity-60 ${
                    errors.email
                      ? 'border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/20'
                      : 'border-white/15 focus:border-leaf-300 focus:ring-leaf-300/20'
                  }`}
                />
              </div>
              {errors.email && (
                <p id="admin-email-error" role="alert" className="text-xs text-rose-300">{errors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold text-charcoal-200">
                Password
              </label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                <input
                  id="admin-password"
                  type="password"
                  value={form.password}
                  onChange={updateField('password')}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={errors.password ? 'admin-password-error' : undefined}
                  disabled={isSubmitting}
                  className={`w-full rounded-xl border bg-white/5 py-3 pl-10 pr-3.5 text-sm text-white placeholder:text-charcoal-500 focus:outline-none focus:ring-2 disabled:opacity-60 ${
                    errors.password
                      ? 'border-rose-400/70 focus:border-rose-400 focus:ring-rose-400/20'
                      : 'border-white/15 focus:border-leaf-300 focus:ring-leaf-300/20'
                  }`}
                />
              </div>
              {errors.password && (
                <p id="admin-password-error" role="alert" className="text-xs text-rose-300">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-leaf-400 px-4 py-3 text-sm font-bold text-charcoal-950 transition-colors hover:bg-leaf-300 focus:outline-none focus:ring-2 focus:ring-leaf-300/50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Verifying access...' : 'Sign in to admin console'}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-xs leading-relaxed text-charcoal-400">
            Administrator accounts are provisioned by the platform owner. New accounts cannot grant
            themselves admin access through public registration.
          </p>
        </div>
      </main>
    </div>
  );
};

export default AdminLoginPage;
