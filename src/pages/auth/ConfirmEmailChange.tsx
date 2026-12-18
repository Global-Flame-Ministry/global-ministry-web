import React, { useState, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import AuthShell from '../../components/auth/AuthShell';
import { LinkButton } from '../../components/ui/Button';
import { Spinner } from '../../components/ui/States';
import { accountApi } from '../../api/accountApi';
import { useAuth } from '../../context/useAuthContext';
import { getErrorMessage } from '../../utils/apiError';

const ConfirmEmailChange: React.FC = () => {
  const [searchParams]   = useSearchParams();
  const location         = useLocation();
  const { isAuthenticated, authReady } = useAuth();

  const token    = searchParams.get('token');
  const newEmail = searchParams.get('newEmail');
  const [result, setResult] = useState<{ status: 'success' | 'error'; message: string } | null>(null);

  // Derived, not stored: a broken link, the session still loading (#10), signed out, or the API's answer.
  const linkInvalid = !token || !newEmail;
  const status: 'loading' | 'success' | 'error' | 'not-logged-in' =
    linkInvalid ? 'error'
    : !authReady ? 'loading'
    : !isAuthenticated ? 'not-logged-in'
    : result?.status ?? 'loading';
  const message = linkInvalid
    ? 'Invalid confirmation link. Please request a new email change.'
    : result?.message ?? '';

  useEffect(() => {
    if (linkInvalid || !authReady || !isAuthenticated) return;
    let cancelled = false;
    accountApi.confirmEmailChange(newEmail, token)
      .then(res => {
        if (!cancelled) setResult({ status: 'success', message: res.data?.data?.message || 'Your email address has been updated.' });
      })
      .catch(err => {
        if (!cancelled) setResult({ status: 'error', message: getErrorMessage(err, 'Confirmation failed. The link may have expired.') });
      });
    return () => { cancelled = true; };
  }, [linkInvalid, authReady, isAuthenticated, newEmail, token]);

  const title = {
    loading: 'Confirming your new email…',
    success: 'Email address updated',
    error: 'We couldn’t confirm the change',
    'not-logged-in': 'Sign in to finish',
  }[status];
  return (
    <AuthShell title={title}>
      <div role="status" aria-live="polite">
        {status === 'loading' && <Spinner label="Confirming your new email" />}
        {status === 'success' && (
          <>
            <p className="text-body">{message} Please sign in again with your new email address.</p>
            <LinkButton to="/login" block className="mt-6">Sign in again</LinkButton>
          </>
        )}
        {status === 'error' && (
          <>
            <p className="text-body">{message}</p>
            <LinkButton to="/dashboard" variant="secondary" block className="mt-6">Go to my account</LinkButton>
          </>
        )}
        {status === 'not-logged-in' && (
          <>
            <p className="text-body">Sign in to the account that asked for this change, and we’ll finish confirming your new email address.</p>
            <LinkButton to="/login" state={{ from: location.pathname + location.search }} block className="mt-6">Sign in to confirm</LinkButton>
          </>
        )}
      </div>
    </AuthShell>
  );
};

export default ConfirmEmailChange;
