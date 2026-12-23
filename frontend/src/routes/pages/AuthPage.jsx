import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Mail, Sprout, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { authService } from '@/services';
import { friendlyAuthError } from '@/utils/authErrors';
import { ROUTES } from '@/routes/routes.config';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const destinationForRole = (role) => {
  if (role === 'ngo') return ROUTES.NGO_DASHBOARD;
  if (role === 'government') return ROUTES.GOVERNMENT_DASHBOARD;
  return ROUTES.DASHBOARD;
};

export const AuthPage = ({ mode = 'login' }) => {
  const isRegister = mode === 'register';
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'adopter', rememberMe: false });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setNotice('');
  };

  const validate = () => {
    const nextErrors = {};
    if (isRegister && form.name.trim().length < 2) nextErrors.name = 'Enter your full name.';
    if (!emailPattern.test(form.email)) nextErrors.email = 'Enter a valid email address.';
    if (form.password.length < 12) nextErrors.password = 'Password must be at least 12 characters.';
    if (isRegister && form.confirmPassword !== form.password) nextErrors.confirmPassword = 'Passwords do not match.';
    if (isRegister && !form.role) nextErrors.role = 'Select a role.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setNotice('');
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const user = isRegister
        ? await authService.register({ name: form.name.trim(), email: form.email.trim(), password: form.password })
        : await authService.login(form.email.trim(), form.password);
      navigate(destinationForRole(user?.role), { replace: true });
    } catch (error) {
      setNotice(friendlyAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = () => {
    if (!emailPattern.test(form.email)) {
      setErrors((current) => ({ ...current, email: 'Enter your email first to simulate a reset.' }));
      return;
    }
    setNotice(`Prototype reset instructions simulated for ${form.email}. No email was sent.`);
  };

  return (
    <div className="mx-auto flex min-h-[620px] max-w-5xl items-center justify-center py-8">
      <div className="grid w-full overflow-hidden rounded-3xl border border-warm-200 bg-white shadow-card lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative hidden overflow-hidden bg-forest-950 p-10 text-white lg:block">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1473448912268-2022ce9509d8?auto=format&fit=crop&w=1000&q=80')] bg-cover bg-center opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-br from-forest-950 via-forest-950/85 to-forest-800/50" />
          <div className="relative flex h-full flex-col justify-between">
            <div><div className="inline-flex rounded-2xl border border-leaf-200/30 bg-white/10 p-3 text-leaf-200"><Sprout className="h-6 w-6" /></div><p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-leaf-200">GreenRoots portal</p><h2 className="mt-3 text-3xl font-extrabold leading-tight">Grow a measurable future.</h2><p className="mt-4 max-w-sm text-sm leading-relaxed text-forest-100">Track tree adoption, field evidence, and environmental impact in one transparent prototype workspace.</p></div>
            <p className="text-xs text-forest-200">Firebase authentication · Live Firestore data</p>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-forest-700">{isRegister ? 'Create account' : 'Welcome back'}</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal-900">{isRegister ? 'Join GreenRoots' : 'Sign in to GreenRoots'}</h1><p className="mt-2 text-sm text-charcoal-600">{isRegister ? 'Create your account to start exploring restoration impact.' : 'Continue to your environmental impact workspace.'}</p></div>

          {notice && <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900">{notice}</div>}
          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            {isRegister && <Input label="Name" placeholder="Your full name" value={form.name} onChange={(event) => updateField('name', event.target.value)} error={errors.name} leftIcon={<User className="h-4 w-4" />} autoComplete="name" />}
            <Input label="Email" type="email" placeholder="you@example.com" value={form.email} onChange={(event) => updateField('email', event.target.value)} error={errors.email} leftIcon={<Mail className="h-4 w-4" />} autoComplete="email" />
            <Input label="Password" type="password" placeholder="At least 12 characters" value={form.password} onChange={(event) => updateField('password', event.target.value)} error={errors.password} leftIcon={<LockKeyhole className="h-4 w-4" />} autoComplete={isRegister ? 'new-password' : 'current-password'} />
            {isRegister && <Input label="Confirm password" type="password" placeholder="Repeat your password" value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} error={errors.confirmPassword} leftIcon={<LockKeyhole className="h-4 w-4" />} autoComplete="new-password" />}
                    {isRegister && <div className="rounded-xl border border-warm-200 bg-warm-50 px-3.5 py-3 text-sm text-charcoal-700"><span className="font-semibold">Account type:</span> Adopter. NGO and Government accounts are provisioned by an authorized administrator. A verification email will be sent after registration.</div>}

            {!isRegister && <div className="flex items-center justify-between gap-3"><label className="flex items-center gap-2 text-sm text-charcoal-600"><input type="checkbox" checked={form.rememberMe} onChange={(event) => updateField('rememberMe', event.target.checked)} className="h-4 w-4 rounded border-warm-300 text-forest-700 focus:ring-forest-600" />Remember me</label><button type="button" onClick={handleForgotPassword} className="text-sm font-semibold text-forest-700 hover:text-forest-900">Forgot password?</button></div>}
            <Button type="submit" className="w-full justify-center" size="lg" isLoading={isSubmitting} rightIcon={<ArrowRight className="h-4 w-4" />}>{isRegister ? 'Create account' : 'Login'}</Button>
          </form>

          <p className="mt-6 text-center text-sm text-charcoal-600">{isRegister ? 'Already have an account?' : 'New to GreenRoots?'} <Link to={isRegister ? '/login' : '/register'} className="font-bold text-forest-700 hover:text-forest-900">{isRegister ? 'Login' : 'Register'}</Link></p>
          <p className="mt-5 text-center text-[11px] leading-relaxed text-charcoal-500">Your account and session are securely managed by the GreenRoots API.</p>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
