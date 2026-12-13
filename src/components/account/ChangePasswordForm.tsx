import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { accountApi } from '../../api/accountApi';
import { setAccessToken } from '../../api/authSession';
import { getApiProblem, getErrorMessage } from '../../utils/apiError';
import { PasswordField } from '../ui/Field';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

/** Dashboard "Security" card (#14, AUTH-004). Other devices are signed out on success. */
export default function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [fieldError, setFieldError] = useState<{ current?: string; next?: string; confirm?: string }>({});

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: typeof fieldError = {};
    if (!current) errors.current = 'Enter your current password.';
    if (next.length < 8) errors.next = 'Use at least 8 characters.';
    else if (next === current) errors.next = 'Choose a password different from your current one.';
    if (confirm !== next) errors.confirm = "The passwords don't match.";
    setFieldError(errors);
    if (Object.keys(errors).length) return;

    setSaving(true);
    try {
      const res = await accountApi.changePassword({ currentPassword: current, newPassword: next, confirmPassword: confirm });
      const token = res.data?.data?.accessToken;
      if (token) setAccessToken(token);
      setCurrent('');
      setNext('');
      setConfirm('');
      toast.success('Password changed. Other devices have been signed out.');
    } catch (err) {
      const problem = getApiProblem(err);
      if (problem?.code === 'current_password_incorrect') {
        setFieldError({ current: 'That is not your current password.' });
      } else if (problem?.code === 'password_rejected') {
        setFieldError({ next: getErrorMessage(err) });
      } else {
        toast.error(getErrorMessage(err, 'Could not change your password. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card padding="lg" aria-labelledby="security-heading">
      <h2 id="security-heading" className="text-xl">Change password</h2>
      <p className="mt-2 text-body">
        You’ll stay signed in here. Any other devices will be signed out, and we’ll email you to confirm the change.
      </p>
      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-5 sm:max-w-md">
        <PasswordField id="current-password" label="Current password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={fieldError.current} />
        <PasswordField id="new-password" label="New password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} error={fieldError.next} />
        <PasswordField id="confirm-password" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={fieldError.confirm} />
        <div><Button type="submit" loading={saving}>{saving ? 'Saving…' : 'Change password'}</Button></div>
      </form>
    </Card>
  );
}
