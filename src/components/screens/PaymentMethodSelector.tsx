import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronRight, Lock, ShieldCheck } from 'lucide-react';
import { PAYMENT_METHODS, type PaymentMethodId } from '../../lib/payments/constants';
import { Button } from '../ui';

interface PaymentMethodSelectorProps {
  amount: number;
  amountDisplay: string;
  description: string;
  onSelectMethod: (methodId: PaymentMethodId, billingDetails: BillingDetails) => Promise<void>;
  onCancel: () => void;
}

export interface BillingDetails {
  name: string;
  email: string;
  phone: string;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  amount,
  amountDisplay,
  description,
  onSelectMethod,
  onCancel,
}) => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId | null>(null);
  const [billingDetails, setBillingDetails] = useState<BillingDetails>({
    name: '',
    email: '',
    phone: '',
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleProceed = async () => {
    if (!selectedMethod) {
      setError('Please select a payment method');
      return;
    }

    // Validate billing details
    if (!billingDetails.name || !billingDetails.email || !billingDetails.phone) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate phone format (Philippine mobile numbers)
    const phoneRegex = /^(09|\+639)\d{9}$/;
    if (!phoneRegex.test(billingDetails.phone)) {
      setError('Please enter a valid Philippine mobile number (09XXXXXXXXX)');
      return;
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(billingDetails.email)) {
      setError('Please enter a valid email address');
      return;
    }

    setError(null);
    setIsProcessing(true);

    try {
      await onSelectMethod(selectedMethod, billingDetails);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Payment failed. Please try again.');
      setIsProcessing(false);
    }
  };

  const popularMethods: PaymentMethodId[] = ['gcash', 'maya'];
  const otherMethods: PaymentMethodId[] = ['card', 'grabpay'];

  return (
    <div className="fixed inset-0 z-50 bg-i0/65 flex items-end md:items-center justify-center p-0 md:p-4">
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        data-presence="trust"
        className="bg-wh w-full md:max-w-md md:rounded-[20px] rounded-t-[28px] shadow-toast overflow-hidden max-h-[90vh] flex flex-col font-body text-i0"
      >
        {/* Header */}
        <div className="bg-d90 px-6 py-6 text-wh">
          <h2 className="text-2xl font-brand font-bold tracking-[-0.02em] mb-2">Choose Payment Method</h2>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-brand font-extrabold">{amountDisplay}</span>
            <span className="text-wh/80 text-sm">{description}</span>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Beta payment policy (P0-5 Option A): HireHero holds no funds. */}
          <div className="flex items-start gap-3 rounded-2xl border border-d30/40 bg-d5 px-4 py-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-d60" aria-hidden />
            <div className="min-w-0">
              <p className="font-body text-sm font-bold text-i0">You pay directly — no fund holding</p>
              <p className="mt-0.5 font-body text-xs leading-snug text-i2">
                HireHero doesn’t hold your money. Pay the worker directly on completion,
                confirmed by QR / GPS check-in. If something’s wrong, raise a dispute and
                our team will review it.
              </p>
            </div>
          </div>

          {/* Popular Payment Methods */}
          <div>
            <h3 className="text-sm font-semibold text-i2 mb-3 uppercase">
              Most Popular
            </h3>
            <div className="space-y-3">
              {popularMethods.map((methodId) => {
                const method = PAYMENT_METHODS[methodId];
                const isSelected = selectedMethod === methodId;

                return (
                  <button
                    key={methodId}
                    onClick={() => setSelectedMethod(methodId)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                      isSelected
                        ? 'border-d60 bg-d60/5 shadow-md'
                        : 'border-line hover:border-d30 hover:bg-d5'
                    }`}
                  >
                    <div className="text-4xl">{method.icon}</div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-i0">{method.name}</div>
                      <div className="text-sm text-i2">{method.description}</div>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 bg-d60 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-wh" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Other Payment Methods */}
          <div>
            <h3 className="text-sm font-semibold text-i2 mb-3 uppercase">
              Other Options
            </h3>
            <div className="space-y-3">
              {otherMethods.map((methodId) => {
                const method = PAYMENT_METHODS[methodId];
                const isSelected = selectedMethod === methodId;

                return (
                  <button
                    key={methodId}
                    onClick={() => setSelectedMethod(methodId)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                      isSelected
                        ? 'border-d60 bg-d60/5 shadow-md'
                        : 'border-line hover:border-d30 hover:bg-d5'
                    }`}
                  >
                    <div className="text-4xl">{method.icon}</div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-i0">{method.name}</div>
                      <div className="text-sm text-i2">{method.description}</div>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 bg-d60 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-wh" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Billing Details Form */}
          {selectedMethod && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4 pt-4 border-t border-line"
            >
              <h3 className="font-brand font-semibold text-i0">Billing Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-i1 mb-2">
                  Full Name <span className="text-neg">*</span>
                </label>
                <input
                  type="text"
                  value={billingDetails.name}
                  onChange={(e) => setBillingDetails({ ...billingDetails, name: e.target.value })}
                  placeholder="Juan Dela Cruz"
                  className="w-full min-h-11 px-4 py-3 text-base border border-line rounded-xl focus:ring-2 focus:ring-d60 focus:ring-offset-2 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-i1 mb-2">
                  Email <span className="text-neg">*</span>
                </label>
                <input
                  type="email"
                  value={billingDetails.email}
                  onChange={(e) => setBillingDetails({ ...billingDetails, email: e.target.value })}
                  placeholder="juan@example.com"
                  className="w-full min-h-11 px-4 py-3 text-base border border-line rounded-xl focus:ring-2 focus:ring-d60 focus:ring-offset-2 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-i1 mb-2">
                  Mobile Number <span className="text-neg">*</span>
                </label>
                <input
                  type="tel"
                  value={billingDetails.phone}
                  onChange={(e) => setBillingDetails({ ...billingDetails, phone: e.target.value })}
                  placeholder="09171234567"
                  className="w-full min-h-11 px-4 py-3 text-base border border-line rounded-xl focus:ring-2 focus:ring-d60 focus:ring-offset-2 outline-none"
                />
                <p className="text-xs text-i2 mt-1">Format: 09XXXXXXXXX</p>
              </div>
            </motion.div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-neg-bg border border-neg/30 rounded-xl text-neg text-sm">
              {error}
            </div>
          )}

          {/* Security Note */}
          <div className="flex items-start gap-3 p-4 bg-d5 border border-d10 rounded-xl">
            <Lock className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-i2">
              <div className="font-semibold text-i0 mb-1">Secure Payment</div>
              Powered by PayMongo. Your payment information is encrypted and secure.
            </div>
          </div>
        </div>

        {/* Footer - Fixed at bottom */}
        <div className="border-t border-line p-6 space-y-3 bg-wh">
          <Button
            onClick={handleProceed}
            disabled={!selectedMethod || isProcessing}
            className="w-full min-h-11 py-4 bg-a50 hover:bg-a60 text-wh font-bold text-[17px] rounded-2xl shadow-apoy disabled:bg-line disabled:text-i2 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <div className="w-5 h-5 border-2 border-wh/30 border-t-wh rounded-full animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Proceed to Payment
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </Button>
          
          <button
            onClick={onCancel}
            disabled={isProcessing}
            className="w-full min-h-11 py-3 text-i2 hover:text-i0 font-medium disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};
