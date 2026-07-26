/**
 * AuthModal Component
 * Unified authentication modal with email/password and Google OAuth
 * Supports both signup and login modes
 */

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle, Chrome, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';
import React, { useState } from 'react';
import { Logo } from '../ui/Logo';

interface AuthModalProps {
  isOpen: boolean;
  mode: 'signup' | 'login';
  onClose: () => void;
  onSignUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  onLoginWithEmail: (email: string, password: string) => Promise<void>;
  onGoogleAuth: () => Promise<void>;
  onSwitchMode: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  mode,
  onClose,
  onSignUpWithEmail,
  onLoginWithEmail,
  onGoogleAuth,
  onSwitchMode,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  const isSignup = mode === 'signup';

  // Validation
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    // Min 8 chars, 1 uppercase, 1 number
    return password.length >= 8 && /[A-Z]/.test(password) && /[0-9]/.test(password);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validation
      if (!validateEmail(email)) {
        throw new Error('Please enter a valid email address');
      }

      if (isSignup && (!firstName.trim() || !lastName.trim())) {
        throw new Error('Please enter your first and last name');
      }

      if (!validatePassword(password)) {
        throw new Error('Password must be at least 8 characters with 1 uppercase and 1 number');
      }

      // Execute auth action
      if (isSignup) {
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        await onSignUpWithEmail(email, password, fullName);
        setEmailSent(true);
      } else {
        await onLoginWithEmail(email, password);
        // Modal will close automatically via onClose prop after successful login
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);

    try {
      await onGoogleAuth();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google authentication failed');
    } finally {
      setLoading(false);
    }
  };

  // Reset state when switching modes
  const handleSwitchMode = () => {
    setError('');
    setEmailSent(false);
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    onSwitchMode();
  };

  // Email verification success screen
  if (emailSent) {
    return (
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-d90 z-[1000]"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto"
            >
              <div data-presence="focused" className="bg-wh rounded-[20px] shadow-toast p-8 text-center font-body">
                <div className="w-16 h-16 bg-pos-bg rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle size={32} strokeWidth={2} className="text-pos" />
                </div>
                <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Check your email!</h2>
                <p className="font-body text-sm text-i2 mb-6 leading-relaxed">
                  We sent a verification link to{' '}
                  <span className="font-semibold text-i0">{email}</span>. Click the link to activate
                  your account.
                </p>
                <button
                  onClick={onClose}
                    className="min-h-12 w-full bg-a50 hover:bg-a60 text-wh font-body font-bold text-base rounded-2xl py-3 shadow-apoy transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-d90 z-[1000]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto max-h-[90vh] overflow-y-auto"
          >
            <div data-presence="focused" className="bg-wh rounded-[20px] shadow-toast overflow-hidden font-body">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-d90/10 hover:bg-d90/20 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                aria-label="Close authentication"
              >
                <X size={18} className="text-i0" />
              </button>

              {/* Header */}
              <div className="bg-d70 px-6 pt-10 pb-8 text-center">
                <Logo size={18} variant="white" className="mb-5 justify-center" />
                <h2 className="font-brand font-bold text-2xl text-wh mb-2">
                  {isSignup ? 'Join HireHero' : 'Welcome Back!'}
                </h2>
                <p className="font-body text-sm text-wh/80">
                  {isSignup
                    ? 'Create your account to get started'
                    : 'Sign in to continue your search'}
                </p>
              </div>

              {/* Form */}
              <div className="px-6 py-6 bg-wh">
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  {/* Name field (signup only) */}
                  {isSignup && (
                    <>
                      <div>
                        <label className="block font-body text-sm font-semibold text-i0 mb-2">
                          First Name
                        </label>
                        <div className="relative">
                          <User
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-i3"
                          />
                          <input
                            type="text"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Juan"
                            className="w-full pl-11 pr-4 py-3 bg-bg border border-line rounded-xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 transition-colors"
                            required
                            disabled={loading}
                            autoComplete="given-name"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-body text-sm font-semibold text-i0 mb-2">
                          Last Name
                        </label>
                        <div className="relative">
                          <User
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-i3"
                          />
                          <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Dela Cruz"
                            className="w-full pl-11 pr-4 py-3 bg-bg border border-line rounded-xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 transition-colors"
                            required
                            disabled={loading}
                            autoComplete="family-name"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Email field */}
                  <div>
                    <label className="block font-body text-sm font-semibold text-i0 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-i3"
                      />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="juan@example.com"
                        className="w-full pl-11 pr-4 py-3 bg-bg border border-line rounded-xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 transition-colors"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Password field */}
                  <div>
                    <label className="block font-body text-sm font-semibold text-i0 mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <Lock
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-i3"
                      />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isSignup ? 'Min 8 chars, 1 uppercase, 1 number' : '••••••••'}
                        className="w-full pl-11 pr-12 py-3 bg-bg border border-line rounded-xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 transition-colors"
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-xl text-i3 hover:text-i0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Error message */}
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-neg-bg border border-neg/20 rounded-xl p-3 flex items-start gap-2"
                    >
                      <AlertCircle size={16} className="text-neg flex-shrink-0 mt-0.5" />
                      <p className="font-body text-xs text-neg leading-relaxed">{error}</p>
                    </motion.div>
                  )}

                  {/* Submit button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-12 w-full bg-a50 hover:bg-a60 text-wh font-body font-bold text-base rounded-2xl py-3.5 flex items-center justify-center gap-2 shadow-apoy transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-wh/30 border-t-wh rounded-full animate-spin" />
                        <span>{isSignup ? 'Creating account...' : 'Signing in...'}</span>
                      </>
                    ) : (
                      <span>{isSignup ? 'Create Account' : 'Sign In'}</span>
                    )}
                  </button>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-3 my-5">
                  <div className="flex-1 h-px bg-line" />
                  <span className="font-body text-xs text-i3 font-semibold">OR</span>
                  <div className="flex-1 h-px bg-line" />
                </div>

                {/* Google button */}
                <button
                  onClick={handleGoogleAuth}
                  disabled={loading}
                  className="min-h-12 w-full bg-wh hover:bg-d5 text-i0 font-body font-bold text-base rounded-2xl py-3.5 flex items-center justify-center gap-2 border border-line transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                >
                  <Chrome className="h-5 w-5 text-d60" />
                  <span>Continue with Google</span>
                </button>

                {/* Switch mode */}
                <p className="text-center font-body text-sm text-i2 mt-5">
                  {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
                  <button
                    onClick={handleSwitchMode}
                    disabled={loading}
                    className="min-h-11 px-1 text-d60 hover:text-d80 font-semibold underline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                  >
                    {isSignup ? 'Log in' : 'Sign up'}
                  </button>
                </p>

                {/* Terms */}
                {isSignup && (
                  <p className="text-center font-body text-xs text-i3 mt-4 leading-relaxed">
                    By signing up, you agree to our{' '}
                    <span className="text-d60 font-semibold">Terms</span> &{' '}
                    <span className="text-d60 font-semibold">Privacy Policy</span>
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default AuthModal;
