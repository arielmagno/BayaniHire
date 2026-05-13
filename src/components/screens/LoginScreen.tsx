/**
 * LoginScreen (Grab-style)
 * Clean authentication flow with Bayani branding
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { LogoBadge } from '../ui/Logo';
import { AlertCircle } from 'lucide-react';

export function LoginScreen() {
  const { signInWithGoogle } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError('Failed to sign in. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{
        background: 'linear-gradient(165deg, #042E29 0%, #08574D 60%, #12A898 100%)',
      }}
    >
      {/* Top section with logo */}
      <motion.div
        className="flex-1 flex flex-col items-center justify-center px-6 pb-12"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="mb-6">
          <LogoBadge size={80} />
        </div>
        <h1 className="font-brand font-bold text-[38px] text-white tracking-[-1.2px] leading-none mb-2.5">
          Bayani<span style={{ color: '#FFAA82' }}>Hire</span>
        </h1>
        <p className="font-body text-[15px] text-white/75 text-center leading-[1.6] max-w-[280px]">
          Connect with skilled Filipino workers in your area
        </p>
      </motion.div>

      {/* Bottom card */}
      <motion.div
        className="bg-white rounded-t-[28px] p-6 pt-8 pb-10"
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        style={{ boxShadow: '0 -4px 32px rgba(0,0,0,.13)' }}
      >
        <div className="max-w-md mx-auto">
          <h2 className="font-brand font-bold text-[22px] text-[#1A1209] mb-1.5">Welcome back!</h2>
          <p className="font-body text-[14px] text-[#7A6E63] mb-6">
            Sign in to continue your search
          </p>

          {/* Google Sign In Button */}
          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full bg-white border-2 border-[#E2DDD8] rounded-[16px] px-6 py-4 
                     flex items-center justify-center gap-3 cursor-pointer transition-all duration-200
                     hover:bg-[#F5F2EE] hover:border-[#12A898] active:scale-[0.98]
                     disabled:opacity-50 disabled:cursor-not-allowed
                     shadow-[0_2px_8px_rgba(0,0,0,.08)]"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-[#B5AFA8] border-t-[#12A898] rounded-full animate-spin" />
                <span className="font-body font-semibold text-[15px] text-[#36291A]">
                  Signing in...
                </span>
              </>
            ) : (
              <>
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
                <span className="font-body font-bold text-[16px] text-[#36291A]">
                  Continue with Google
                </span>
              </>
            )}
          </button>

          {/* Error message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 bg-[#FCECEA] border border-[#D9302544] rounded-[14px] p-3.5 flex items-start gap-2.5"
            >
              <AlertCircle
                size={18}
                strokeWidth={2}
                className="text-[#D93025] flex-shrink-0 mt-0.5"
              />
              <p className="font-body text-[13px] text-[#D93025] leading-[1.5]">{error}</p>
            </motion.div>
          )}

          {/* Terms */}
          <p className="font-body text-[11.5px] text-[#7A6E63] text-center mt-6 leading-[1.6]">
            By continuing, you agree to our{' '}
            <button className="text-[#12A898] font-semibold">Terms</button> &{' '}
            <button className="text-[#12A898] font-semibold">Privacy Policy</button>
          </p>

          {/* Features */}
          <div className="mt-8 pt-6 border-t border-[#E2DDD8]">
            <div className="space-y-3">
              {[
                { emoji: '⚡', text: 'Find verified workers nearby' },
                { emoji: '🛡️', text: 'Safe & secure platform' },
                { emoji: '💬', text: 'Direct messaging with workers' },
              ].map(({ emoji, text }) => (
                <div key={text} className="flex items-center gap-3">
                  <span className="text-[18px]">{emoji}</span>
                  <span className="font-body text-[13px] text-[#36291A]">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
