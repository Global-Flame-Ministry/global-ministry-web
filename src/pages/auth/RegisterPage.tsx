import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';

import { getErrorMessage } from '../../utils/apiError';
import AuthShell from '../../components/auth/AuthShell';
import { PasswordField, TextField } from '../../components/ui/Field';
import { Button } from '../../components/ui/Button';
import TurnstileWidget from '../../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../../security/useTurnstileReady';
import { Address, CheckEmailModal } from '../../components/newsletter/CheckEmailModal';
import { Confetti } from '../../components/newsletter/Confetti';

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(50),
  lastName: z.string().min(2, 'Last name must be at least 2 characters').max(50),
  userName: z.string().min(3, 'Username must be at least 3 characters').max(50),
  email: z.string().min(1, 'Email is required').email('Please enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[^a-zA-Z0-9]/, 'Must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  newsletter: z.boolean().optional(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type RegisterFormData = z.infer<typeof registerSchema>;

const RegisterPage = () => {
  const botReady = useTurnstileReady('register');
  const [isLoading, setIsLoading]       = useState(false);
  const navigate = useNavigate();
  const [created, setCreated] = useState<{ email: string; newsletter: boolean } | null>(null);
  const [searchParams] = useSearchParams();

  const {
  register,
  handleSubmit,
  formState: { errors },
} = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: searchParams.get('firstName')?.replace(/[^a-zA-Z\s-]/g, '') ?? '',
      lastName:  searchParams.get('lastName')?.replace(/[^a-zA-Z\s-]/g, '') ?? '',
      email:     searchParams.get('email')?.replace(/[^a-zA-Z0-9@.\-_]/g, '') ?? '',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    try {
      const response = await authApi.register({
        firstName: data.firstName,
        lastName:  data.lastName,
        userName:  data.userName,
        email:     data.email,
        password:  data.password,
        newsletter: !!data.newsletter,
      });
      if (response.data.isSuccess) {
        setCreated({ email: data.email.trim(), newsletter: !!data.newsletter });
      } else {
        toast.error(response.data.message || 'Registration failed');
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Registration failed.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      wide
      title="Create your account"
      description="An account lets you attach files to prayer requests and join the youth community."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-plum underline-offset-4 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="First name" autoComplete="given-name" error={errors.firstName?.message} {...register('firstName')} />
          <TextField label="Last name" autoComplete="family-name" error={errors.lastName?.message} {...register('lastName')} />
        </div>
        <TextField label="Username" autoComplete="username" autoCapitalize="none" error={errors.userName?.message} {...register('userName')} />
        <TextField label="Email address" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint="At least 8 characters, with a capital letter, a number and a symbol."
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordField label="Confirm password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-plum-tint p-4">
          <input
            type="checkbox"
            {...register('newsletter')}
            className="mt-0.5 size-5 shrink-0 rounded border-control accent-[var(--color-plum)]"
          />
          <span>
            <span className="block font-semibold text-ink">Yes, email me new posts from Global Flame Ministry</span>
            <span className="mt-1 block text-sm text-body">
              Teachings and stories, straight to your inbox. No spam. Unsubscribe any time with one click.
            </span>
          </span>
        </label>
        <TurnstileWidget action="register" />
        <Button type="submit" block loading={isLoading} disabled={!botReady}>{isLoading ? 'Creating your account…' : 'Create account'}</Button>
      </form>
      {!!created && <Confetti />}
      <CheckEmailModal
        open={!!created}
        email={created?.email ?? ''}
        onClose={() => navigate('/login')}
        title="Account created! 🎉"
        description={
          <>
            One last step: we’ve sent a link to <Address email={created?.email ?? ''} />. Tap it to activate your account
            {created?.newsletter ? ' and start getting new posts by email' : ''}.
          </>
        }
        closeLabel="Go to sign in"
      />
    </AuthShell>
  );
};

export default RegisterPage;
