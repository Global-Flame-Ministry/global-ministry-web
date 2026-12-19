import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { authApi } from '../../api/authApi';
import AuthShell from '../../components/auth/AuthShell';
import { Button, LinkButton } from '../../components/ui/Button';
import { TextField } from '../../components/ui/Field';
import TurnstileWidget from '../../components/ui/TurnstileWidget';
import { useTurnstileReady } from '../../security/useTurnstileReady';

const schema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
});

type FormData = z.infer<typeof schema>;

const ForgotPasswordPage = () => {
  const botReady = useTurnstileReady('forgot-password');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      await authApi.forgotPassword(data);
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setIsLoading(false);
    }
  };

  return submitted ? (
    <AuthShell title="Check your email" description="If an account exists for that address, a password reset link is on its way. Check your spam folder too.">
      <LinkButton to="/login" block>Back to sign in</LinkButton>
    </AuthShell>
  ) : (
    <AuthShell
      title="Reset your password"
      description="Enter your email address and we’ll send you a link to choose a new password."
      footer={<>Remembered it? <Link to="/login" className="font-semibold text-plum underline-offset-4 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <TextField label="Email address" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <TurnstileWidget action="forgot-password" />
        <Button type="submit" block loading={isLoading} disabled={!botReady}>Send reset link</Button>
      </form>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
