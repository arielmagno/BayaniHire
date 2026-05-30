/**
 * AuthModal Component
 * Unified authentication modal with email/password and Google OAuth
 * Supports both signup and login modes
 */

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';
import React, { useState } from 'react';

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
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setLoading(true);

    try {
      await onGoogleAuth();
    } catch (err: any) {
      setError(err.message || 'Google authentication failed');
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
              className="fixed inset-0 bg-i0/60 backdrop-blur-sm z-[1000]"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto"
            >
              <div className="bg-wh rounded-3xl shadow-2xl p-8 text-center">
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
                  className="w-full bg-d60 hover:bg-d80 text-wh font-body font-bold text-base rounded-2xl py-3 transition-colors"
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
            className="fixed inset-0 bg-i0/60 backdrop-blur-sm z-[1000]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="bg-wh rounded-3xl shadow-2xl overflow-hidden">
              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-i0/10 hover:bg-i0/20 flex items-center justify-center transition-colors"
              >
                <X size={18} className="text-i0" />
              </button>

              {/* Header */}
              <div className="bg-gradient-to-br from-d60 to-d80 px-6 pt-10 pb-8 text-center">
                <h2 className="font-brand font-bold text-2xl text-wh mb-2">
                  {isSignup ? 'Join BayaniHire' : 'Welcome Back!'}
                </h2>
                <p className="font-body text-sm text-wh/80">
                  {isSignup
                    ? 'Create your account to get started'
                    : 'Sign in to continue your search'}
                </p>
              </div>

              {/* Form */}
              <div className="px-6 py-6 bg-white">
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
                            className="w-full pl-11 pr-4 py-3 bg-bg border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none transition-colors"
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
                            className="w-full pl-11 pr-4 py-3 bg-bg border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none transition-colors"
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
                        className="w-full pl-11 pr-4 py-3 bg-bg border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none transition-colors"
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
                        className="w-full pl-11 pr-12 py-3 bg-bg border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none transition-colors"
                        required
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-i3 hover:text-i0 transition-colors"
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
                    className="w-full bg-a50 hover:bg-a60 text-wh font-body font-bold text-base rounded-2xl py-3.5 flex items-center justify-center gap-2 shadow-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                  className="w-full bg-wh hover:bg-d5 text-i0 font-body font-bold text-base rounded-2xl py-3.5 flex items-center justify-center gap-2 border-2 border-line transition-colors disabled:opacity-50"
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
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                {/* Switch mode */}
                <p className="text-center font-body text-sm text-i2 mt-5">
                  {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
                  <button
                    onClick={handleSwitchMode}
                    disabled={loading}
                    className="text-d60 hover:text-d80 font-semibold underline transition-colors"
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
