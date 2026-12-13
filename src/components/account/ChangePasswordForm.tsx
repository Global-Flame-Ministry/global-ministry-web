import { useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { KeyRound, Loader, Eye, EyeOff } from 'lucide-react';
import { accountApi } from '../../api/accountApi';
import { setAccessToken } from '../../api/authSession';
import { getApiProblem, getErrorMessage } from '../../utils/apiError';

/** Dashboard "Security" card (#14, AUTH-004). Other devices are signed out on success. */
export default function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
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

  const input = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    autoComplete: string,
    error?: string,
  ) => (
    <div>
      <label htmlFor={id} className="block text-xs font-bold text-slate-700 uppercase tracking-widest mb-1.5">
        {label}
      </label>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full px-4 py-2.5 border rounded-xl text-sm outline-none transition-colors bg-white ${
          error ? 'border-red-400 focus:border-red-500' : 'border-slate-200 focus:border-fuchsia-500'
        }`}
      />
      {!!error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );

  return (
    <section aria-labelledby="security-heading" className="mt-6 bg-white rounded-2xl border border-slate-200 p-6">
      <div className="flex items-center gap-2 mb-1">
        <KeyRound className="w-4 h-4 text-fuchsia-600" aria-hidden="true" />
        <h2 id="security-heading" className="font-bold text-slate-900">Change password</h2>
      </div>
      <p className="text-xs text-slate-500 mb-5">
        You'll stay signed in here. Any other devices will be signed out, and we'll email you to confirm the change.
      </p>
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:max-w-md">
        {input('current-password', 'Current password', current, setCurrent, 'current-password', fieldError.current)}
        {input('new-password', 'New password', next, setNext, 'new-password', fieldError.next)}
        {input('confirm-password', 'Confirm new password', confirm, setConfirm, 'new-password', fieldError.confirm)}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-colors disabled:opacity-40 flex items-center gap-2"
          >
            {saving ? <Loader className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : null}
            {saving ? 'Saving…' : 'Change password'}
          </button>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
            aria-pressed={show}
          >
            {show ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
            {show ? 'Hide passwords' : 'Show passwords'}
          </button>
        </div>
      </form>
    </section>
  );
}
