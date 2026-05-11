import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronRight, Lock } from 'lucide-react';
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
    } catch (err: any) {
      setError(err.message || 'Payment failed. Please try again.');
      setIsProcessing(false);
    }
  };

  const popularMethods: PaymentMethodId[] = ['gcash', 'maya'];
  const otherMethods: PaymentMethodId[] = ['card', 'grabpay'];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4">
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        className="bg-white w-full md:max-w-md md:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#16A696] to-[#0E7A6F] px-6 py-6 text-white">
          <h2 className="text-2xl font-bold mb-2">Choose Payment Method</h2>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold">{amountDisplay}</span>
            <span className="text-white/80 text-sm">{description}</span>
          </div>
        </div>

        {/* Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Popular Payment Methods */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
              ⭐ Most Popular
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
                        ? 'border-[#16A696] bg-[#16A696]/5 shadow-md'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="text-4xl">{method.icon}</div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-gray-900">{method.name}</div>
                      <div className="text-sm text-gray-600">{method.description}</div>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 bg-[#16A696] rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Other Payment Methods */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-3 uppercase">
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
                        ? 'border-[#16A696] bg-[#16A696]/5 shadow-md'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="text-4xl">{method.icon}</div>
                    <div className="flex-1 text-left">
                      <div className="font-semibold text-gray-900">{method.name}</div>
                      <div className="text-sm text-gray-600">{method.description}</div>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 bg-[#16A696] rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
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
              className="space-y-4 pt-4 border-t border-gray-200"
            >
              <h3 className="font-semibold text-gray-900">Billing Information</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={billingDetails.name}
                  onChange={(e) => setBillingDetails({ ...billingDetails, name: e.target.value })}
                  placeholder="Juan Dela Cruz"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16A696] focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={billingDetails.email}
                  onChange={(e) => setBillingDetails({ ...billingDetails, email: e.target.value })}
                  placeholder="juan@example.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16A696] focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={billingDetails.phone}
                  onChange={(e) => setBillingDetails({ ...billingDetails, phone: e.target.value })}
                  placeholder="09171234567"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16A696] focus:border-transparent outline-none"
                />
                <p className="text-xs text-gray-500 mt-1">Format: 09XXXXXXXXX</p>
              </div>
            </motion.div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Security Note */}
          <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
            <Lock className="w-5 h-5 text-gray-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-gray-600">
              <div className="font-semibold text-gray-900 mb-1">Secure Payment</div>
              Powered by PayMongo. Your payment information is encrypted and secure.
            </div>
          </div>
        </div>

        {/* Footer - Fixed at bottom */}
        <div className="border-t border-gray-200 p-6 space-y-3 bg-white">
          <Button
            onClick={handleProceed}
            disabled={!selectedMethod || isProcessing}
            className="w-full py-4 bg-[#16A696] hover:bg-[#0E7A6F] text-white font-bold text-lg rounded-xl disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isProcessing ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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
            className="w-full py-3 text-gray-600 hover:text-gray-900 font-medium disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};
