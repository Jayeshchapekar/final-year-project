import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../context/useAuthStore';
import { authApi } from '../../api/authApi';
import { toast } from 'react-hot-toast';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

export default function GoogleLoginButton({
  roleCode = 'FARMER',
  text = 'signin_with', // 'signin_with' | 'signup_with' | 'continue_with'
  onSuccess,
}) {
  const buttonRef = useRef(null);
  const [isGsiLoaded, setIsGsiLoaded] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const { setToken, fetchUser } = useAuthStore();
  const navigate = useNavigate();

  const handleCredentialResponse = async (response) => {
    if (!response?.credential) {
      toast.error('Google sign-in failed. Please try again.');
      return;
    }

    setIsAuthenticating(true);
    try {
      const res = await authApi.loginWithGoogle({
        credential: response.credential,
        role_code: roleCode,
      });

      const token = res.access_token || res.token;
      if (token) {
        setToken(token);
        await fetchUser();
        toast.success(`Welcome, ${res.first_name || 'Farmer'}! 🌾`);
        if (onSuccess) {
          onSuccess(res);
        } else {
          navigate('/');
        }
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('Google OAuth error:', err?.message || 'OAuth failure');
      }
      const detail = err.response?.data?.detail || 'Failed to authenticate with Google';
      toast.error(detail);
    } finally {
      setIsAuthenticating(false);
    }
  };

  useEffect(() => {
    let checkInterval = null;

    const initializeGoogle = () => {
      if (!CLIENT_ID) {
        return false;
      }

      if (window.google?.accounts?.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: CLIENT_ID,
            callback: handleCredentialResponse,
            auto_select: false,
            cancel_on_tap_outside: true,
          });

          if (buttonRef.current) {
            while (buttonRef.current.firstChild) {
              buttonRef.current.removeChild(buttonRef.current.firstChild);
            }
            window.google.accounts.id.renderButton(buttonRef.current, {
              type: 'standard',
              theme: 'outline',
              size: 'large',
              text: text,
              shape: 'rectangular',
              logo_alignment: 'left',
              width: buttonRef.current.offsetWidth ? Math.max(buttonRef.current.offsetWidth, 250) : 320,
            });
          }
          setIsGsiLoaded(true);
          return true;
        } catch (e) {
          if (import.meta.env.DEV) {
            console.warn('Google GSI initialization error:', e?.message);
          }
        }
      }
      return false;
    };

    if (!initializeGoogle()) {
      // Poll briefly if script is still loading
      checkInterval = setInterval(() => {
        if (initializeGoogle()) {
          clearInterval(checkInterval);
        }
      }, 300);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
    };
  }, [roleCode, text]);

  // Fallback click handler if clicked before renderButton finishes
  const handleFallbackClick = () => {
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    } else {
      toast.error('Google Sign-In is still loading. Please check your internet connection.');
    }
  };

  return (
    <div className="w-full flex flex-col items-center">
      {isAuthenticating && (
        <div className="py-2.5 flex items-center justify-center gap-2 text-sm text-emerald-700 font-medium animate-pulse">
          <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          Signing in with Google...
        </div>
      )}

      {/* Target container for Google standard button */}
      <div
        ref={buttonRef}
        className={`w-full flex justify-center min-h-[44px] ${isAuthenticating ? 'hidden' : 'block'}`}
      />

      {/* Graceful fallback button shown only if GSI hasn't rendered yet */}
      {!isGsiLoaded && !isAuthenticating && (
        <button
          type="button"
          onClick={handleFallbackClick}
          className="w-full py-2.5 px-4 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm transition flex items-center justify-center gap-3"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Sign in with Google</span>
        </button>
      )}
    </div>
  );
}
