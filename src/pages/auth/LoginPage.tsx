import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';
import { useAuth } from '../../context/useAuthContext';
import { setAccessToken } from '../../api/authSession';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import AuthShell, { AuthNotice } from '../../components/auth/AuthShell';
import { PasswordField, TextField } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import TurnstileWidget from '../../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../../security/useTurnstileReady';

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
});

type LoginFormData = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const botReady = useTurnstileReady('login');
  const [isLoading, setIsLoading] = useState(false);
  // Set when the password was right but the email isn't confirmed yet (403 email_not_confirmed).
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');

  const resendConfirmation = async () => {
    if (!unconfirmedEmail) return;
    setResendState('sending');
    try {
      await authApi.resendConfirmation({ email: unconfirmedEmail });
      setResendState('sent');
    } catch (err) {
      setResendState('idle');
      toast.error(getErrorMessage(err, 'Could not send the email. Please try again.'));
    }
  };
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const from = (location.state as { from?: string })?.from ?? '/';

  useEffect(() => {
    if (searchParams.get('confirmed') === 'true') {
      toast.success('Email confirmed successfully. You can now sign in.');
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      remember: false,
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setUnconfirmedEmail(null);
    setResendState('idle');
    try {
      const response = await authApi.login(data);
      const loginData = response.data.data;
      if (!loginData) {
        toast.error(response.data.message || 'Login failed');
        setIsLoading(false);
        return;
      }
      const { accessToken, user: userData } = loginData;
      setAccessToken(accessToken);
      login(userData);
      toast.success(`Welcome back, ${userData.firstName}`);
      if (userData.roles?.includes('Admin')) {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      if (getErrorCode(err) === 'email_not_confirmed') {
        setUnconfirmedEmail(data.email);
      } else {
        toast.error(getErrorMessage(err, 'Invalid email or password. Please try again.'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      description="Welcome back. Sign in to your Global Flame account."
      footer={<>New here? <Link to="/register" className="font-semibold text-plum underline-offset-4 hover:underline">Create an account</Link></>}
    >
      {!!from && from !== '/' && <AuthNotice>Please sign in to continue.</AuthNotice>}
      {!!unconfirmedEmail && (
        <AuthNotice tone="warning">
          <p className="font-semibold">Please confirm your email address first.</p>
          <p className="mt-1">
            We sent a confirmation link to <span className="font-medium">{unconfirmedEmail}</span>. Check your inbox and spam folder.
          </p>
          {resendState === 'sent' ? (
            <p className="mt-2 font-medium">A new link is on its way.</p>
          ) : (
            <button
              type="button"
              onClick={resendConfirmation}
              disabled={resendState === 'sending' || !botReady}
              className="mt-2 font-semibold text-plum underline underline-offset-4 disabled:opacity-60"
            >
              {resendState === 'sending' ? 'Sending…' : 'Send a new confirmation link'}
            </button>
          )}
        </AuthNotice>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <TextField label="Email address" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <div>
          <PasswordField label="Password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
          <p className="mt-2 text-right text-sm">
            <Link to="/forgot-password" className="font-medium text-plum underline-offset-4 hover:underline">Forgot your password?</Link>
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] text-body">
          <input {...register('remember')} type="checkbox" className="size-4 accent-plum" />
          Keep me signed in on this device
        </label>
        {/* One check for both sign-in and the "resend the confirmation email" link. */}
        <TurnstileWidget action={['login', 'resend-confirmation']} />
        <Button type="submit" block loading={isLoading} disabled={!botReady}>{isLoading ? 'Signing in…' : 'Sign in'}</Button>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
