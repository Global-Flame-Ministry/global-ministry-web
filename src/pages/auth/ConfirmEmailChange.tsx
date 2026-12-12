import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { Check, X, Loader, Mail, ArrowLeft } from 'lucide-react';
import { accountApi } from '../../api/accountApi';
import { useAuth } from '../../context/useAuthContext';
import { getErrorMessage } from '../../utils/apiError';

const ConfirmEmailChange: React.FC = () => {
  const [searchParams]   = useSearchParams();
  const navigate         = useNavigate();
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

  return (
    <div className="min-h-screen bg-slate-50 flex items-center
      justify-center px-6">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200
        w-full max-w-md p-10 text-center">

        {status === 'loading' && (
          <>
            <div className="w-16 h-16 bg-fuchsia-50 rounded-full flex
              items-center justify-center mx-auto mb-6">
              <Loader className="w-8 h-8 text-fuchsia-600 animate-spin" />
            </div>
            <h2 className="text-xl font-serif font-bold text-slate-900 mb-2">
              Confirming your email...
            </h2>
            <p className="text-slate-400 text-sm">Please wait a moment.</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex
              items-center justify-center mx-auto mb-6">
              <Check className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="text-xl font-serif font-bold text-slate-900 mb-3">
              Email Updated
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              {message}
            </p>
            <p className="text-slate-400 text-xs mb-6">
              Please log in again with your new email address.
            </p>
            <Link
              to="/login"
              className="block w-full py-3 bg-slate-900 text-white
                font-black uppercase tracking-widest text-xs rounded-xl
                hover:bg-fuchsia-600 transition-all"
            >
              Log In Again
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-red-50 rounded-full flex
              items-center justify-center mx-auto mb-6">
              <X className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-serif font-bold text-slate-900 mb-3">
              Confirmation Failed
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              {message}
            </p>
            <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 px-8 py-4 border-2 border-slate-200 text-slate-700 font-bold uppercase tracking-widest text-xs hover:border-fuchsia-300 hover:text-fuchsia-600 transition-all duration-200 rounded-lg cursor-pointer">
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </button>
          </>
        )}

        {status === 'not-logged-in' && (
          <>
            <div className="w-16 h-16 bg-fuchsia-50 rounded-full flex
              items-center justify-center mx-auto mb-6">
              <Mail className="w-8 h-8 text-fuchsia-600" />
            </div>
            <h2 className="text-xl font-serif font-bold text-slate-900 mb-3">
              Login Required
            </h2>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              Sign in to the account that asked for this change, and we'll
              finish confirming your new email address.
            </p>
            <button
              onClick={() => navigate('/login', {
                state: { from: window.location.pathname + window.location.search }
              })}
              className="block w-full py-3 bg-slate-900 text-white
                font-black uppercase tracking-widest text-xs rounded-xl
                hover:bg-fuchsia-600 transition-all"
            >
              Log In to Confirm
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default ConfirmEmailChange;