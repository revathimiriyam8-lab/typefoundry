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
