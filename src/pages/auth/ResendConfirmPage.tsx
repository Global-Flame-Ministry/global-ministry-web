import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
  email: z.string().min(1, 'Email is required').email('Please enter a valid email'),
});

type FormData = z.infer<typeof schema>;

const ResendConfirmPage = () => {
  const botReady = useTurnstileReady('resend-confirmation');
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: searchParams.get('email') ?? '' }, // from the confirm-email page
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      await authApi.resendConfirmation({ email: data.email });
      setSubmitted(true);
    } catch {
      // Always show success — prevents email enumeration
      setSubmitted(true);
    } finally {
      setIsLoading(false);
    }
  };

  return submitted ? (
    <AuthShell title="Check your email" description="If an account exists for that address, a new confirmation link is on its way. Check your spam folder too.">
      <LinkButton to="/login" block>Go to sign in</LinkButton>
    </AuthShell>
  ) : (
    <AuthShell
      title="Resend the confirmation email"
      description="Enter the email you registered with and we’ll send a new confirmation link."
      footer={<>Already confirmed? <Link to="/login" className="font-semibold text-plum underline-offset-4 hover:underline">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <TextField label="Email address" type="email" autoComplete="email" inputMode="email" error={errors.email?.message} {...register('email')} />
        <TurnstileWidget action="resend-confirmation" />
        <Button type="submit" block loading={isLoading} disabled={!botReady}>Send a new link</Button>
      </form>
    </AuthShell>
  );
};

export default ResendConfirmPage;
