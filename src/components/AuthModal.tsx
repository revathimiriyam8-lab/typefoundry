import React, { useEffect, useState } from 'react';
import { X, AlertCircle, Lock } from 'lucide-react';
import {
  getAuthStatus,
  loginStudioUser,
  registerStudioUser,
  type StudioUser,
} from '../services/api.ts';

interface AuthModalProps {
  open: boolean;
  reason?: string | null;
  onClose: () => void;
  onAuthenticated: (user: StudioUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  reason,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [hasUsers, setHasUsers] = useState<boolean | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);
    getAuthStatus()
      .then((res) => {
        if (cancelled) return;
        setHasUsers(res.hasUsers);
        setMode(res.hasUsers ? 'login' : 'register');
      })
      .catch(() => {
        if (!cancelled) {
          setHasUsers(true);
          setMode('login');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Enter your name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === 'register'
          ? await registerStudioUser({ name: name.trim(), email: trimmedEmail, password })
          : await loginStudioUser({ email: trimmedEmail, password });

      setPassword('');
      setConfirmPassword('');
      onAuthenticated(result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19161D]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#221E27] border border-[#E5DFD6] dark:border-[#36303E] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5DFD6] dark:border-[#36303E]">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-[#655E6B] dark:text-[#ABA2B3] mb-1">
              <Lock className="w-3.5 h-3.5 text-[#47334F] dark:text-[#D9A9B5]" />
              <span>Local Studio Account</span>
            </div>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-semibold text-[#29252D] dark:text-[#F4EFE8]"
            >
              {mode === 'login' ? 'Sign in to TypeFoundry' : 'Create a Local Account'}
            </h2>
            {reason && (
              <p className="mt-1 text-xs text-[#655E6B] dark:text-[#ABA2B3]">{reason}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="p-1.5 rounded-lg text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8] hover:bg-[#FAF7F2] dark:hover:bg-[#2B2632] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-[#221E27] text-[#29252D] dark:text-[#F4EFE8] shadow-xs'
                : 'text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'register'
                ? 'bg-white dark:bg-[#221E27] text-[#29252D] dark:text-[#F4EFE8] shadow-xs'
                : 'text-[#655E6B] dark:text-[#ABA2B3] hover:text-[#29252D] dark:hover:text-[#F4EFE8]'
            }`}
          >
            Create Account
          </button>
        </div>

        {hasUsers === false && mode === 'register' && (
          <p className="mt-3 text-xs text-[#655E6B] dark:text-[#ABA2B3] leading-relaxed">
            No local studio account exists yet. Create your designer credentials to unlock editing,
            saving, and binary font export on this machine.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1"
              >
                Designer Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Clara Lindqvist"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D9A9B5]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1"
            >
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="designer@studio.local"
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D9A9B5]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
              className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D9A9B5]"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-[#29252D] dark:text-[#F4EFE8] mb-1"
              >
                Confirm Password
              </label>
              <input
                id="auth-confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#FAF7F2] dark:bg-[#19161D] border border-[#E5DFD6] dark:border-[#36303E] text-[#29252D] dark:text-[#F4EFE8] focus:outline-none focus:border-[#47334F] dark:focus:border-[#D9A9B5]"
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[#47334F] text-white hover:bg-[#392840] dark:bg-[#EAE4F5] dark:text-[#29252D] dark:hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating Account…'
              : mode === 'login'
              ? 'Sign In & Continue'
              : 'Create Account & Continue'}
          </button>

          <p className="text-[11px] text-[#655E6B] dark:text-[#ABA2B3] text-center">
            Credentials are salted and hashed locally inside your studio folder — no external
            cloud or database is used.
          </p>
        </form>
      </div>
    </div>
  );
};
