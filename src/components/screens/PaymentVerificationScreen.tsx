/**
 * Payment Verification Screen
 *
 * Handles offline payment confirmation workflow:
 * 1. Worker completes job → Requests payment verification
 * 2. Hiring manager confirms payment sent (with optional proof)
 * 3. Worker verifies payment received (Accept/Decline)
 * 4. 24-hour auto-escalation if no response
 * 5. Dispute handling and admin review
 *
 * Important: Platform does NOT handle payments directly.
 * All payments are settled offline between parties.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileText,
  Shield,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { PaymentMethod, PaymentVerification } from '../../types/workflow';
import { Avatar } from '../ui/Avatar';

interface PaymentVerificationScreenProps {
  payment: PaymentVerification;
  userType: 'hiring-manager' | 'worker';
  workerName: string;
  workerPhoto?: string;
  managerName: string;
  managerPhoto?: string;
  onConfirmPayment: (method: PaymentMethod, proofURL?: string, notes?: string) => void;
  onVerifyPayment: (verified: boolean, notes?: string) => void;
  onDispute: (reason: string) => void;
  onRequestOnlinePayment?: () => void;
  onBack: () => void;
}

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: string }[] = [
  { value: 'cash', label: 'Cash', icon: '💵' },
  { value: 'gcash', label: 'GCash', icon: '📱' },
  { value: 'paymaya', label: 'PayMaya', icon: '💳' },
  { value: 'bank-transfer', label: 'Bank Transfer', icon: '🏦' },
  { value: 'online-payment', label: 'Online Payment', icon: '🌐' },
  { value: 'other', label: 'Other', icon: '💰' },
];

export const PaymentVerificationScreen: React.FC<PaymentVerificationScreenProps> = ({
  payment,
  userType,
  workerName,
  workerPhoto,
  managerName,
  managerPhoto,
  onConfirmPayment,
  onVerifyPayment,
  onDispute,
  onRequestOnlinePayment,
  onBack,
}) => {
  const [step, setStep] = useState<
    'initial' | 'manager-confirm' | 'worker-verify' | 'complete' | 'disputed'
  >(
    payment.status === 'pending-worker-completion'
      ? 'initial'
      : payment.status === 'pending-manager-confirmation'
        ? 'manager-confirm'
        : payment.status === 'pending-worker-verification'
          ? 'worker-verify'
          : payment.status === 'verified'
            ? 'complete'
            : payment.status === 'disputed'
              ? 'disputed'
              : 'initial',
  );

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('cash');
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Calculate time remaining for auto-escalation
  const [timeRemaining, setTimeRemaining] = useState<number>(0);

  useEffect(() => {
    if (payment.escalationDeadline && payment.status === 'pending-worker-verification') {
      const interval = setInterval(() => {
        const remaining = Math.floor((payment.escalationDeadline.getTime() - Date.now()) / 1000);
        setTimeRemaining(Math.max(0, remaining));
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [payment.escalationDeadline, payment.status]);

  const formatTimeRemaining = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  const handleProofUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('File too large. Maximum 5MB.');
      return;
    }

    setUploadingProof(true);

    try {
      // In production: Upload to Firebase Storage
      // For now, create a local preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofImage(reader.result as string);
        setUploadingProof(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload proof. Please try again.');
      setUploadingProof(false);
    }
  };

  const handleConfirmPayment = () => {
    onConfirmPayment(selectedMethod, proofImage || undefined, notes || undefined);
    setStep('worker-verify');
  };

  const handleVerifyPayment = (verified: boolean) => {
    if (verified) {
      onVerifyPayment(true, notes || undefined);
      setStep('complete');
    } else {
      setShowDisputeModal(true);
    }
  };

  const handleDispute = () => {
    onDispute(disputeReason);
    setStep('disputed');
    setShowDisputeModal(false);
  };

  return (
    <div className="absolute inset-0 bg-bg flex flex-col">
      {/* Header */}
      <div className="bg-wh border-b border-line px-5 py-4 flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 hover:bg-d10 rounded-xl transition-colors"
          aria-label="Go back"
        >
          <ChevronLeft className="w-5 h-5 text-i1" />
        </button>
        <div className="flex-1">
          <h1 className="font-brand text-xl font-bold text-i0">Payment Verification</h1>
          <p className="font-body text-xs text-i2 mt-0.5">
            {step === 'initial' && 'Job completed - Awaiting payment'}
            {step === 'manager-confirm' && 'Confirm payment details'}
            {step === 'worker-verify' && 'Verify payment received'}
            {step === 'complete' && 'Payment verified'}
            {step === 'disputed' && 'Payment disputed'}
          </p>
        </div>
      </div>

      {/* Important Disclaimer */}
      <div className="mx-5 mt-4 bg-a50/10 border-2 border-a50/30 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-a50 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-brand text-sm font-bold text-i0 mb-1">Important Notice</h3>
            <p className="font-body text-xs text-i1 leading-relaxed">
              BayaniHire does <strong>not</strong> handle payments directly. All payments are
              settled offline between parties. Logging payment information is for{' '}
              <strong>security and documentation only</strong>. If proof shows user did not make
              payment, account will be manually reviewed and may face{' '}
              <strong className="text-neg">permanent suspension</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {/* Job Summary */}
        <div className="bg-wh border border-line rounded-2xl p-5">
          <h3 className="font-brand text-sm font-bold text-i0 mb-4">Job Summary</h3>

          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="font-body text-sm text-i2">Worker</span>
              <div className="flex items-center gap-2">
                {workerPhoto && <Avatar src={workerPhoto} initials={workerName[0]} size={24} />}
                <span className="font-body text-sm font-semibold text-i0">{workerName}</span>
              </div>
            </div>

            <div className="flex justify-between">
              <span className="font-body text-sm text-i2">Hiring Manager</span>
              <div className="flex items-center gap-2">
                {managerPhoto && <Avatar src={managerPhoto} initials={managerName[0]} size={24} />}
                <span className="font-body text-sm font-semibold text-i0">{managerName}</span>
              </div>
            </div>

            <div className="h-px bg-line" />

            <div className="flex justify-between">
              <span className="font-body text-sm text-i2">Hours Worked</span>
              <span className="font-body text-sm font-semibold text-i0">
                {payment.actualHoursWorked.toFixed(2)}h
              </span>
            </div>

            <div className="flex justify-between">
              <span className="font-body text-sm text-i2">Agreed Rate</span>
              <span className="font-body text-sm font-semibold text-i0">
                {formatPHP(payment.agreedRate)}/hr
              </span>
            </div>

            <div className="h-px bg-line" />

            <div className="flex justify-between items-center">
              <span className="font-brand text-base font-bold text-i0">Total Amount</span>
              <span className="font-brand text-2xl font-bold text-g50">
                {formatPHP(payment.finalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Step: Initial - Worker completed job */}
        {step === 'initial' && userType === 'worker' && (
          <div className="bg-d10 border border-d30 rounded-2xl p-5 text-center">
            <div className="w-16 h-16 bg-d60 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-wh" />
            </div>
            <h3 className="font-brand text-lg font-bold text-i0 mb-2">Job Completed!</h3>
            <p className="font-body text-sm text-i1 mb-4">
              Waiting for {managerName} to confirm payment has been sent.
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-i2">
              <Clock className="w-4 h-4" />
              <span>They have 24 hours to respond</span>
            </div>
          </div>
        )}

        {/* Step: Manager Confirm Payment */}
        {step === 'manager-confirm' && userType === 'hiring-manager' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            <div className="bg-wh border border-line rounded-2xl p-5">
              <h3 className="font-brand text-base font-bold text-i0 mb-4">
                Have you sent the payment?
              </h3>

              {/* Payment Method Selection */}
              <div className="space-y-3 mb-5">
                <label className="font-body text-sm font-semibold text-i0">
                  Select Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method.value}
                      onClick={() => setSelectedMethod(method.value)}
                      className={cn(
                        'p-3 rounded-xl border-2 transition-all font-body text-sm font-semibold text-left',
                        selectedMethod === method.value
                          ? 'bg-d10 border-d60 text-i0'
                          : 'bg-bg border-line text-i2 hover:border-d30',
                      )}
                    >
                      <span className="text-lg mr-2">{method.icon}</span>
                      {method.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Proof Upload */}
              <div className="space-y-3 mb-5">
                <label className="font-body text-sm font-semibold text-i0">
                  Upload Proof of Payment <span className="text-i3 font-normal">(Optional)</span>
                </label>

                {proofImage ? (
                  <div className="relative">
                    <img
                      src={proofImage}
                      alt="Payment proof"
                      className="w-full h-48 object-cover rounded-xl border-2 border-line"
                    />
                    <button
                      onClick={() => setProofImage(null)}
                      className="absolute top-2 right-2 p-2 bg-neg text-wh rounded-full shadow-lg hover:bg-neg/90"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleProofUpload}
                      className="hidden"
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingProof}
                      className="w-full py-4 border-2 border-dashed border-line rounded-xl hover:border-d60 hover:bg-d10 transition-colors flex flex-col items-center justify-center gap-2"
                    >
                      {uploadingProof ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                          className="w-6 h-6 border-2 border-d60 border-t-transparent rounded-full"
                        />
                      ) : (
                        <>
                          <Upload className="w-6 h-6 text-i2" />
                          <span className="font-body text-sm text-i2">
                            Take photo or upload receipt
                          </span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>

              {/* Notes */}
              <div className="space-y-2 mb-5">
                <label className="font-body text-sm font-semibold text-i0">
                  Additional Notes <span className="text-i3 font-normal">(Optional)</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Paid via GCash, reference #123456..."
                  className="w-full px-4 py-3 bg-bg border border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 min-h-[100px] resize-none"
                />
              </div>

              {/* Security Notice */}
              <div className="bg-neg/10 border border-neg/30 rounded-xl p-3 mb-5">
                <div className="flex items-start gap-2">
                  <Shield className="w-4 h-4 text-neg flex-shrink-0 mt-0.5" />
                  <p className="font-body text-xs text-i1 leading-relaxed">
                    This confirmation is logged for security. False payment claims may result in
                    account suspension.
                  </p>
                </div>
              </div>

              <button
                onClick={handleConfirmPayment}
                className="w-full py-4 bg-d60 text-wh rounded-xl font-brand font-bold text-base hover:bg-d60/90 transition-colors flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                Confirm Payment Sent
              </button>
            </div>

            {/* Future Feature: Request Online Payment */}
            {onRequestOnlinePayment && (
              <button
                onClick={onRequestOnlinePayment}
                className="w-full py-3 bg-bg border border-line text-i1 rounded-xl font-body font-semibold text-sm hover:bg-d10 transition-colors"
              >
                Request Online Payment Instead (Coming Soon)
              </button>
            )}
          </motion.div>
        )}

        {/* Step: Worker Verify Payment */}
        {step === 'worker-verify' && userType === 'worker' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
          >
            {/* Auto-escalation timer */}
            {timeRemaining > 0 && (
              <div className="bg-a50/10 border border-a50/30 rounded-xl px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-a50" />
                  <span className="font-body text-sm font-semibold text-i0">
                    Respond within: {formatTimeRemaining(timeRemaining)}
                  </span>
                </div>
                <span className="font-body text-xs text-i2">Auto-escalates after 24h</span>
              </div>
            )}

            <div className="bg-wh border border-line rounded-2xl p-5">
              <h3 className="font-brand text-base font-bold text-i0 mb-2">
                Verify Payment Received
              </h3>
              <p className="font-body text-sm text-i2 mb-5">
                {managerName} confirmed they sent payment via{' '}
                <strong>{payment.paymentMethod}</strong>.
              </p>

              {/* Payment Details */}
              {payment.managerNotes && (
                <div className="bg-bg rounded-xl p-4 mb-5">
                  <p className="font-body text-sm font-semibold text-i0 mb-2">Manager's Notes:</p>
                  <p className="font-body text-sm text-i1 leading-relaxed italic">
                    "{payment.managerNotes}"
                  </p>
                </div>
              )}

              {/* Proof Image */}
              {payment.paymentProofURL && (
                <div className="mb-5">
                  <p className="font-body text-sm font-semibold text-i0 mb-2">Proof of Payment:</p>
                  <img
                    src={payment.paymentProofURL}
                    alt="Payment proof"
                    className="w-full h-64 object-contain bg-bg rounded-xl border border-line"
                  />
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2 mb-5">
                <label className="font-body text-sm font-semibold text-i0">
                  Additional Notes <span className="text-i3 font-normal">(Optional)</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Received payment on May 14..."
                  className="w-full px-4 py-3 bg-bg border border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 min-h-[80px] resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => handleVerifyPayment(false)}
                  className="flex-1 py-4 bg-bg border-2 border-neg/50 text-neg rounded-xl font-body font-bold text-sm hover:bg-neg/10 transition-colors"
                >
                  Payment Not Received
                </button>
                <button
                  onClick={() => handleVerifyPayment(true)}
                  className="flex-1 py-4 bg-pos text-wh rounded-xl font-brand font-bold text-base hover:bg-pos/90 transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Confirm Received
                </button>
              </div>
            </div>

            {/* Documentation Encouragement */}
            <div className="bg-d10 border border-d30 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-body text-sm font-semibold text-i0 mb-1">
                    Why verify payments?
                  </p>
                  <p className="font-body text-xs text-i1 leading-relaxed">
                    Payment records help protect both parties in case of disputes. Verified payments
                    earn you trust badges and improve your credibility.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Step: Complete */}
        {step === 'complete' && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center py-10"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="w-24 h-24 bg-pos rounded-full flex items-center justify-center mx-auto mb-5"
            >
              <CheckCircle2 className="w-12 h-12 text-wh" />
            </motion.div>

            <h2 className="font-brand text-2xl font-bold text-i0 mb-2">Payment Verified!</h2>
            <p className="font-body text-sm text-i2 mb-6">Transaction completed successfully</p>

            <div className="bg-wh border border-line rounded-2xl p-5 max-w-md mx-auto">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="font-body text-sm text-i2">Amount</span>
                  <span className="font-brand text-lg font-bold text-g50">
                    {formatPHP(payment.finalAmount)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="font-body text-sm text-i2">Payment Method</span>
                  <span className="font-body text-sm font-semibold text-i0 capitalize">
                    {payment.paymentMethod?.replace('-', ' ')}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="font-body text-sm text-i2">Verified At</span>
                  <span className="font-body text-sm font-semibold text-i0">
                    {payment.workerVerifiedAt?.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={onBack}
              className="mt-6 px-8 py-3 bg-d60 text-wh rounded-xl font-body font-bold text-sm hover:bg-d60/90 transition-colors"
            >
              Done
            </button>
          </motion.div>
        )}

        {/* Step: Disputed */}
        {step === 'disputed' && (
          <div className="text-center py-10">
            <div className="w-24 h-24 bg-neg/20 rounded-full flex items-center justify-center mx-auto mb-5">
              <Ban className="w-12 h-12 text-neg" />
            </div>

            <h2 className="font-brand text-2xl font-bold text-i0 mb-2">Payment Disputed</h2>
            <p className="font-body text-sm text-i2 mb-6">
              This case has been escalated for manual review
            </p>

            <div className="bg-a50/10 border border-a50/30 rounded-2xl p-5 max-w-md mx-auto text-left">
              <h3 className="font-brand text-sm font-bold text-i0 mb-3">What happens next?</h3>
              <ul className="space-y-2 font-body text-sm text-i1">
                <li className="flex items-start gap-2">
                  <span className="text-a50 mt-0.5">•</span>
                  <span>Our team will review all evidence and communications</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-a50 mt-0.5">•</span>
                  <span>Both parties will be contacted within 24-48 hours</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-a50 mt-0.5">•</span>
                  <span>Payment proof and logs will be verified</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-a50 mt-0.5">•</span>
                  <span>Decision will be final and binding</span>
                </li>
              </ul>
            </div>

            <button
              onClick={onBack}
              className="mt-6 px-8 py-3 bg-bg border border-line text-i1 rounded-xl font-body font-bold text-sm hover:bg-d10 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        )}
      </div>

      {/* Dispute Modal */}
      <AnimatePresence>
        {showDisputeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-i0/60 backdrop-blur-sm flex items-center justify-center p-5 z-50"
            onClick={() => setShowDisputeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-wh rounded-2xl shadow-2xl max-w-md w-full p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-brand text-xl font-bold text-i0">Report Payment Issue</h3>
                <button
                  onClick={() => setShowDisputeModal(false)}
                  className="p-2 hover:bg-bg rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-i1" />
                </button>
              </div>

              <p className="font-body text-sm text-i2 mb-4">
                Please explain why you're disputing this payment. This will be reviewed by our team.
              </p>

              <textarea
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="e.g., Payment not received, wrong amount, fake proof..."
                className="w-full px-4 py-3 bg-bg border border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 min-h-[120px] resize-none mb-4"
              />

              <div className="bg-neg/10 border border-neg/30 rounded-xl p-3 mb-4">
                <p className="font-body text-xs text-i1 leading-relaxed">
                  <strong>Warning:</strong> False dispute claims are taken seriously and may result
                  in account suspension. Only dispute if you genuinely did not receive payment.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDisputeModal(false)}
                  className="flex-1 py-3 bg-bg border border-line text-i1 rounded-xl font-body font-bold text-sm hover:bg-d10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDispute}
                  disabled={!disputeReason.trim()}
                  className="flex-1 py-3 bg-neg text-wh rounded-xl font-body font-bold text-sm hover:bg-neg/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Submit Dispute
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
