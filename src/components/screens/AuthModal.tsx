/**
 * AuthModal / AuthGate — HireHero Brand 2026 (Kapít)
 * Full-screen focused auth: login-first, Google first, brand primitives.
 * Also usable as dismissible overlay when opened from guest prompts.
 */

import { AnimatePresence, motion } from 'framer-motion';
import type { ConfirmationResult } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Scale,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { LegalTermsPanel } from '../ui/LegalTermsPanel';
import { Logo } from '../ui/Logo';
import { cn, formatPHMobile, isValidPHMobile } from '../../lib/utils';
import { clearRecaptcha, startPhoneSignIn } from '../../lib/authPhone';

const RECAPTCHA_CONTAINER_ID = 'auth-recaptcha-container';

export interface AuthModalProps {
  isOpen: boolean;
  mode: 'signup' | 'login';
  onClose: () => void;
  onSignUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  onLoginWithEmail: (email: string, password: string) => Promise<void>;
  onGoogleAuth: () => Promise<void>;
  onSwitchMode: () => void;
  /** Full-screen gate (default). Overlay keeps a close control for guest prompts. */
  presentation?: 'fullscreen' | 'overlay';
  /** Shown on fullscreen gate — enter guest browse. */
  onBrowseAsGuest?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  mode,
  onClose,
  onSignUpWithEmail,
  onLoginWithEmail,
  onGoogleAuth,
  onSwitchMode,
  presentation = 'fullscreen',
  onBrowseAsGuest,
}) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailSent, setEmailSent] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showFullTerms, setShowFullTerms] = useState(false);
  // Terms popup + scroll-to-end gate (enterprise consent pattern).
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [termsScrolledToEnd, setTermsScrolledToEnd] = useState(false);

  const handleTermsScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 24) {
      setTermsScrolledToEnd(true);
    }
  };
  // Phone / OTP flow
  const [phoneMode, setPhoneMode] = useState(false);
  const [phoneStep, setPhoneStep] = useState<'enter' | 'otp'>('enter');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);

  const isSignup = mode === 'signup';
  const isOverlay = presentation === 'overlay';

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setEmailSent(false);
    setAcceptedTerms(false);
    setShowFullTerms(false);
    setTermsModalOpen(false);
    setTermsScrolledToEnd(false);
    setPhoneMode(false);
    setPhoneStep('enter');
    setPhone('');
    setOtp('');
    setConfirmation(null);
    clearRecaptcha();
  }, [isOpen, mode]);

  const validateEmail = (value: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  const validatePassword = (value: string): boolean => {
    return value.length >= 8 && /[A-Z]/.test(value) && /[0-9]/.test(value);
  };

  const requireTerms = () => {
    if (!acceptedTerms) {
      throw new Error(t('auth.legalAcceptRequired'));
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!validateEmail(email)) {
        throw new Error('Please enter a valid email address');
      }

      if (isSignup && (!firstName.trim() || !lastName.trim())) {
        throw new Error('Please enter your first and last name');
      }

      if (!validatePassword(password)) {
        throw new Error('Password must be at least 8 characters with 1 uppercase and 1 number');
      }

      if (isSignup) {
        requireTerms();
        const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
        await onSignUpWithEmail(email, password, fullName);
        setEmailSent(true);
      } else {
        await onLoginWithEmail(email, password);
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
      if (isSignup) requireTerms();
      await onGoogleAuth();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Google authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchMode = () => {
    setError('');
    setEmailSent(false);
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setAcceptedTerms(false);
    setShowFullTerms(false);
    setTermsModalOpen(false);
    setTermsScrolledToEnd(false);
    onSwitchMode();
  };

  const exitPhoneMode = () => {
    setPhoneMode(false);
    setPhoneStep('enter');
    setOtp('');
    setConfirmation(null);
    setError('');
    clearRecaptcha();
  };

  const handleStartPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!isValidPHMobile(phone)) {
        throw new Error('Enter a valid PH mobile number (e.g. 0917 123 4567).');
      }
      if (isSignup) requireTerms();
      const conf = await startPhoneSignIn(phone, RECAPTCHA_CONTAINER_ID);
      setConfirmation(conf);
      setPhoneStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!confirmation) throw new Error('Please request a code first.');
      if (!/^\d{6}$/.test(otp.trim())) throw new Error('Enter the 6-digit code we texted you.');
      await confirmation.confirm(otp.trim());
      // Success — the global auth listener creates/loads the profile and the
      // parent closes this modal. Just tidy up the reCAPTCHA widget.
      clearRecaptcha();
      if (isOverlay) onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const formBody = emailSent ? (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-pos-bg">
        <CheckCircle size={32} strokeWidth={2} className="text-pos" aria-hidden />
      </div>
      <h2 className="font-brand text-[26px] font-extrabold tracking-tight text-i0 mb-2">
        Check your email
      </h2>
      <p className="font-body text-[16px] leading-relaxed text-i2 mb-8 max-w-[34ch]">
        We sent a verification link to{' '}
        <span className="font-semibold text-i0">{email}</span>. Open it to activate your account.
      </p>
      <Button
        type="button"
        variant="primary"
        size="lg"
        fullWidth
        onClick={() => {
          setEmailSent(false);
          if (isSignup) {
            onSwitchMode();
          } else if (isOverlay) {
            onClose();
          }
        }}
      >
        Got it
      </Button>
    </div>
  ) : (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-6 pb-4 pt-2">
        <Logo size={20} showWordmark className="mb-5" />
        <h1 className="font-brand text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-i0">
          {isSignup ? 'Create your HireHero' : 'Welcome back'}
        </h1>
        <p className="mt-1.5 font-body text-[16px] leading-snug text-i2">
          {isSignup
            ? 'Join skilled workers and clients in your barangay.'
            : 'Sign in to match, chat, and book work nearby.'}
        </p>

        <div
          className="mt-5 grid grid-cols-2 gap-1 rounded-[16px] border-2 border-line bg-bg p-1"
          role="tablist"
          aria-label="Auth mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isSignup}
            disabled={loading}
            onClick={() => {
              if (isSignup) handleSwitchMode();
            }}
            className={`min-h-11 rounded-xl font-body text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 ${
              !isSignup ? 'bg-wh text-d60 shadow-sm' : 'text-i2 hover:text-i0'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isSignup}
            disabled={loading}
            onClick={() => {
              if (!isSignup) handleSwitchMode();
            }}
            className={`min-h-11 rounded-xl font-body text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 ${
              isSignup ? 'bg-wh text-d60 shadow-sm' : 'text-i2 hover:text-i0'
            }`}
          >
            Sign up
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
        {isSignup ? (
          <div className="mb-4 space-y-2.5">
            <div className="rounded-[16px] border-2 border-d30/35 bg-d5/50 px-3.5 py-3">
              <div className="flex items-start gap-2.5">
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-d60" aria-hidden />
                <div className="min-w-0">
                  <p className="font-brand text-sm font-bold text-d90">
                    {t('auth.legalNoticeTitle')}
                  </p>
                  <p className="mt-1 font-body text-xs leading-relaxed text-i1">
                    {t('auth.legalNoticeBody')}
                  </p>
                </div>
              </div>
            </div>
            {acceptedTerms ? (
              <button
                type="button"
                onClick={() => setTermsModalOpen(true)}
                className="flex min-h-12 w-full items-center gap-2.5 rounded-[16px] border-2 border-pos/30 bg-pos-bg px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
              >
                <CheckCircle className="h-5 w-5 shrink-0 text-pos" aria-hidden />
                <span className="flex-1 font-body text-sm font-semibold text-i0">
                  {t('auth.legalAcceptedLabel')}
                </span>
                <span className="font-body text-xs font-semibold text-d60">
                  {t('auth.legalViewAgain')}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTermsModalOpen(true)}
                className="flex min-h-12 w-full items-center gap-2.5 rounded-[16px] border-2 border-d60 bg-wh px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
              >
                <Scale className="h-5 w-5 shrink-0 text-d60" aria-hidden />
                <span className="flex-1 font-body text-sm font-bold text-d60">
                  {t('auth.legalReviewCta')}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-d60" aria-hidden />
              </button>
            )}
          </div>
        ) : null}
        {phoneMode ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={exitPhoneMode}
              disabled={loading}
              className="inline-flex min-h-11 items-center gap-1.5 font-body text-sm font-semibold text-i2 hover:text-i0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
            >
              <ArrowLeft size={16} aria-hidden /> Back
            </button>

            {phoneStep === 'enter' ? (
              <form onSubmit={(e) => void handleStartPhone(e)} className="space-y-3.5">
                <div>
                  <h2 className="font-brand text-[22px] font-extrabold tracking-tight text-i0">
                    Enter your mobile number
                  </h2>
                  <p className="mt-1 font-body text-[15px] text-i2">
                    We&apos;ll text you a 6-digit code to sign in.
                  </p>
                </div>
                <Input
                  label="Mobile number"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0917 123 4567"
                  disabled={loading}
                  required
                  icon={<Smartphone size={18} aria-hidden />}
                />
                {error ? (
                  <div className="flex items-start gap-2 rounded-[16px] border border-neg/20 bg-neg-bg p-3">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-neg" aria-hidden />
                    <p className="font-body text-sm leading-snug text-neg">{error}</p>
                  </div>
                ) : null}
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                  Send code
                </Button>
              </form>
            ) : (
              <form onSubmit={(e) => void handleConfirmOtp(e)} className="space-y-3.5">
                <div>
                  <h2 className="font-brand text-[22px] font-extrabold tracking-tight text-i0">
                    Enter the code
                  </h2>
                  <p className="mt-1 font-body text-[15px] text-i2">
                    Sent to <span className="font-semibold text-i0">{formatPHMobile(phone)}</span>.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setPhoneStep('enter');
                        setOtp('');
                        setError('');
                      }}
                      className="font-semibold text-d60"
                    >
                      Change
                    </button>
                  </p>
                </div>
                <Input
                  label="6-digit code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  disabled={loading}
                  required
                />
                {error ? (
                  <div className="flex items-start gap-2 rounded-[16px] border border-neg/20 bg-neg-bg p-3">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-neg" aria-hidden />
                    <p className="font-body text-sm leading-snug text-neg">{error}</p>
                  </div>
                ) : null}
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                  Verify &amp; continue
                </Button>
              </form>
            )}
          </div>
        ) : (
          <>
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              disabled={loading}
              onClick={() => {
                setError('');
                setPhoneStep('enter');
                setPhoneMode(true);
              }}
              icon={<Smartphone size={18} aria-hidden />}
            >
              Continue with phone
            </Button>

            <div className="my-3 text-center font-body text-xs font-semibold uppercase tracking-wide text-i3">
              or
            </div>

            <Button
          type="button"
          variant="outline"
          size="lg"
          fullWidth
          disabled={loading}
          onClick={() => void handleGoogleAuth()}
          icon={
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                opacity="0.85"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                opacity="0.7"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                opacity="0.55"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          }
          className="!text-d60"
        >
          {loading ? 'Connecting…' : 'Continue with Google'}
        </Button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-line" />
          <span className="font-body text-xs font-semibold uppercase tracking-wide text-i3">
            or use email
          </span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
          {isSignup ? (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Juan"
                autoComplete="given-name"
                disabled={loading}
                required
                icon={<User size={18} aria-hidden />}
              />
              <Input
                label="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Dela Cruz"
                autoComplete="family-name"
                disabled={loading}
                required
                icon={<User size={18} aria-hidden />}
              />
            </div>
          ) : null}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="juan@email.com"
            autoComplete="email"
            disabled={loading}
            required
            icon={<Mail size={18} aria-hidden />}
          />

          <div className="w-full">
            <label className="mb-2 block font-body text-sm font-semibold text-i1">Password</label>
            <div className="relative">
              <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-i3">
                <Lock size={18} aria-hidden />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? 'Min 8 chars, 1 uppercase, 1 number' : '••••••••'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                disabled={loading}
                required
                className="h-14 w-full rounded-xl border-2 border-line bg-wh pl-12 pr-12 font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-bg"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-i3 hover:text-i0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error ? (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 rounded-[16px] border border-neg/20 bg-neg-bg p-3"
            >
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-neg" aria-hidden />
              <p className="font-body text-sm leading-snug text-neg">{error}</p>
            </motion.div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            disabled={isSignup && !acceptedTerms}
          >
            {isSignup ? 'Create account' : 'Sign in'}
          </Button>
          {isSignup && !acceptedTerms ? (
            <p className="text-center font-body text-xs text-i3">
              {t('auth.legalMustAgreeHint')}
            </p>
          ) : null}
        </form>
          </>
        )}

        {onBrowseAsGuest ? (
          <button
            type="button"
            disabled={loading}
            onClick={onBrowseAsGuest}
            className={cn(
              'mt-5 min-h-11 w-full font-body text-sm font-semibold text-d60 hover:text-d80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
            )}
          >
            Browse without account
          </button>
        ) : null}

        {/* Invisible reCAPTCHA mount for Phone Auth (Firebase requirement). */}
        <div id={RECAPTCHA_CONTAINER_ID} />

        {/* Full Terms of Use — scroll to the end to enable "I Agree". */}
        <AnimatePresence>
          {termsModalOpen ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTermsModalOpen(false)}
              className="fixed inset-0 z-[1100] flex items-end justify-center bg-i0/60"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-wh shadow-toast"
              >
                <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
                  <h2 className="font-brand text-lg font-extrabold text-i0">
                    {t('auth.termsModalTitle')}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTermsModalOpen(false)}
                    aria-label={t('settings.close')}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-i2 hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                  >
                    <X size={18} aria-hidden />
                  </button>
                </div>
                <div
                  onScroll={handleTermsScroll}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
                >
                  <LegalTermsPanel />
                </div>
                <div className="shrink-0 space-y-2 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
                  {!termsScrolledToEnd ? (
                    <p className="text-center font-body text-xs font-semibold text-i3">
                      {t('auth.termsScrollHint')}
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={!termsScrolledToEnd}
                    onClick={() => {
                      setAcceptedTerms(true);
                      setTermsModalOpen(false);
                    }}
                  >
                    {t('auth.termsAgreeCta')}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );

  if (isOverlay) {
    return (
      <AnimatePresence>
        {isOpen ? (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-label="Close"
              onClick={onClose}
              className="fixed inset-0 z-[1000] bg-i0/70"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={mode === 'signup' ? 'Create your account' : 'Log in'}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="fixed inset-x-0 bottom-0 z-[1001] mx-auto flex max-h-[min(calc(100dvh-env(safe-area-inset-top)-16px),760px)] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border-t border-line bg-wh shadow-toast"
            >
              <div className="relative flex min-h-0 flex-1 flex-col font-body">
                <div className="flex shrink-0 justify-center pb-1 pt-2.5">
                  <div className="h-1.5 w-12 rounded-full bg-line" aria-hidden />
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full text-i1 hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                  aria-label="Close authentication"
                >
                  <X size={18} aria-hidden />
                </button>
                <div
                  className="flex min-h-0 flex-1 flex-col"
                  style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
                >
                  {formBody}
                </div>
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    );
  }

  return (
    <div
      data-presence="focused"
      className="fixed inset-0 z-[100] flex flex-col bg-wh font-body"
    >
      <div className="shrink-0 pt-safe" />
      {formBody}
      <div style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }} />
    </div>
  );
};

export default AuthModal;
