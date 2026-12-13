import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { authApi } from '../../api/authApi';

import { getErrorMessage } from '../../utils/apiError';
import AuthShell from '../../components/auth/AuthShell';
import { Button, LinkButton } from '../../components/ui/Button';
import { PasswordField } from '../../components/ui/Field';

const schema = z.object({
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[^a-zA-Z0-9]/, 'Must contain at least one special character'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type FormData = z.infer<typeof schema>;

const ResetPasswordPage = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // One route: /reset-password?email=...&token=... (the link in the reset email)
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const token = searchParams.get('token') ?? '';

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  // If no token or email in URL — invalid link
  if (!email || !token) {
    return (
      <AuthShell title="This reset link doesn’t work" description="It may be incomplete or have expired. Ask for a new one; it only takes a moment.">
        <LinkButton to="/forgot-password" block>Send me a new link</LinkButton>
      </AuthShell>
    );
  }

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const response = await authApi.resetPassword({
        email,
        token,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      if (response.data.isSuccess) {
        toast.success('Password reset successfully! Please login with your new password.');
        navigate('/login');
      } else {
        toast.error(response.data.message || 'Password reset failed');
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Password reset failed. The link may have expired.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" description={<>For <span className="font-medium text-ink">{email}</span></>}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint="At least 8 characters, with a capital letter, a number and a symbol."
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <PasswordField label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
        <Button type="submit" block loading={isLoading}>{isLoading ? 'Saving…' : 'Save new password'}</Button>
      </form>
    </AuthShell>
  );
};

export default ResetPasswordPage;
