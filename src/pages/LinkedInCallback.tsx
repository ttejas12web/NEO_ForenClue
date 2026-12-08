import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { SEO } from '../components/layout/SEO';

export default function LinkedInCallback() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    async function processCallback() {
      const callbackOrigin = window.location.origin;
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const error = searchParams.get('error');
      const errorDesc = searchParams.get('error_description');

      if (error) {
        const msg = errorDesc || error || 'LinkedIn authentication was cancelled or failed.';
        setStatus('error');
        setErrorMessage(msg);
        if (window.opener) {
          window.opener.postMessage({ type: 'LINKEDIN_AUTH_ERROR', error: msg, state }, callbackOrigin);
          setTimeout(() => window.close(), 2500);
        }
        return;
      }

      if (!code) {
        setStatus('error');
        setErrorMessage('Missing authorization code from LinkedIn.');
        if (window.opener) {
          window.opener.postMessage({ type: 'LINKEDIN_AUTH_ERROR', error: 'Missing authorization code', state }, callbackOrigin);
          setTimeout(() => window.close(), 2500);
        }
        return;
      }

      try {
        const redirectUri = `${callbackOrigin}/api/auth/linkedin/callback`;
        const response = await fetch('/api/auth/linkedin/callback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ code, state, redirect_uri: redirectUri })
        });
        const contentType = response.headers.get('content-type') || '';
        const data = contentType.includes('application/json')
          ? await response.json().catch(() => null)
          : null;

        if (response && response.ok && data && (data.type === 'LINKEDIN_AUTH_SUCCESS' || data.user || data.customToken)) {
          setStatus('success');
          const payload = {
            type: 'LINKEDIN_AUTH_SUCCESS',
            customToken: data.customToken,
            tempPassword: data.tempPassword,
            email: data.email,
            user: data.user,
            state
          };
          if (window.opener) {
            window.opener.postMessage(payload, callbackOrigin);
            setTimeout(() => window.close(), 1000);
          } else {
            try {
              if (data.user) {
                localStorage.setItem('manualUser', JSON.stringify(data.user));
              }
            } catch (e) {}
            window.location.href = '/';
          }
        } else {
          const errText = data?.error || data?.message || 'Failed to authenticate with LinkedIn backend server.';
          setStatus('error');
          setErrorMessage(errText);
          if (window.opener) {
            window.opener.postMessage({ type: 'LINKEDIN_AUTH_ERROR', error: errText, state }, callbackOrigin);
            setTimeout(() => window.close(), 3000);
          }
        }
      } catch (err: any) {
        console.error("LinkedIn Callback Client Exception:", err);
        const msg = err.message || 'Network error communicating with authentication server.';
        setStatus('error');
        setErrorMessage(msg);
        if (window.opener) {
          window.opener.postMessage({ type: 'LINKEDIN_AUTH_ERROR', error: msg, state }, callbackOrigin);
          setTimeout(() => window.close(), 3000);
        }
      }
    }

    processCallback();
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-[#0b1120] text-white flex items-center justify-center p-6 text-center font-sans">
      <SEO
        title="Account Authentication"
        description="Completing account authentication with ForenClue."
        canonicalPath="/api/auth/linkedin/callback"
        noindex={true}
      />
      <div className="bg-[#111827] border border-white/10 rounded-2xl p-8 max-w-md w-full shadow-2xl space-y-4">
        {status === 'loading' && (
          <>
            <div className="w-12 h-12 border-4 border-[#0A66C2]/30 border-t-[#0A66C2] rounded-full animate-spin mx-auto" />
            <h3 className="text-xl font-bold">Authenticating with LinkedIn</h3>
            <p className="text-sm text-gray-400">Verifying credentials with ForenClue...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
            <h3 className="text-xl font-bold text-emerald-400">Sign-In Successful!</h3>
            <p className="text-sm text-gray-400">Completing sign-in and closing window...</p>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h3 className="text-xl font-bold text-rose-400">Authentication Failed</h3>
            <p className="text-sm text-rose-200/80 bg-rose-950/40 p-3 rounded-lg border border-rose-800/40">{errorMessage}</p>
            <p className="text-xs text-gray-400 mt-2">Closing popup window...</p>
          </>
        )}
      </div>
    </div>
  );
}
