import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Mail, Upload, CheckCircle, ArrowRight, ArrowLeft, Shield } from 'lucide-react';
import { Button, Input, Card } from '../ui';

type VerificationStep = 'intro' | 'phone' | 'email' | 'id' | 'complete';

interface VerificationFlowProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const VerificationFlow: React.FC<VerificationFlowProps> = ({ onComplete, onSkip }) => {
  const [currentStep, setCurrentStep] = useState<VerificationStep>('intro');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [email, setEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [idFile, setIdFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const steps: VerificationStep[] = ['intro', 'phone', 'email', 'id', 'complete'];
  const currentStepIndex = steps.indexOf(currentStep);
  const progressPercentage = ((currentStepIndex + 1) / steps.length) * 100;
  
  const handlePhoneSubmit = async () => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSubmitting(false);
    setCurrentStep('email');
  };
  
  const handleEmailSubmit = async () => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSubmitting(false);
    setCurrentStep('id');
  };
  
  const handleIdSubmit = async () => {
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSubmitting(false);
    setCurrentStep('complete');
  };
  
  const renderIntro = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="flex flex-col items-center text-center"
    >
      <div className="w-24 h-24 bg-gradient-to-br from-[#16A696] to-[#0E7A6F] rounded-full flex items-center justify-center mb-6">
        <Shield className="w-12 h-12 text-white" />
      </div>
      
      <h2 className="text-3xl font-bold text-gray-900 mb-3">Verify Your Identity</h2>
      <p className="text-gray-600 mb-8 max-w-md">
        Help build trust in the BayaniHire community. Verified users get more matches and opportunities.
      </p>
      
      <Card className="mb-8 text-left w-full">
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Phone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Phone Number</h4>
              <p className="text-sm text-gray-600">Verify your phone with SMS code</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Email Address</h4>
              <p className="text-sm text-gray-600">Confirm your email address</p>
            </div>
          </div>
          
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
              <Upload className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Government ID</h4>
              <p className="text-sm text-gray-600">Upload a valid ID for full verification</p>
            </div>
          </div>
        </div>
      </Card>
      
      <Button
        size="lg"
        fullWidth
        onClick={() => setCurrentStep('phone')}
        icon={<ArrowRight className="w-5 h-5" />}
      >
        Start Verification
      </Button>
      
      <button
        onClick={onSkip}
        className="mt-4 text-gray-600 hover:text-gray-800 text-sm underline"
      >
        Skip for now
      </button>
    </motion.div>
  );
  
  const renderPhone = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <button
        onClick={() => setCurrentStep('intro')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>
      
      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
        <Phone className="w-8 h-8 text-blue-600" />
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Verify Phone Number</h2>
      <p className="text-gray-600 mb-6">
        We'll send you a verification code via SMS
      </p>
      
      <div className="space-y-4 mb-6">
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+63 9XX XXX XXXX"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
        />
        
        {phoneNumber && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <Input
              label="Verification Code"
              type="text"
              placeholder="Enter 6-digit code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              maxLength={6}
            />
            <p className="text-sm text-gray-600 mt-2">
              Didn't receive code?{' '}
              <button className="text-[#16A696] font-medium">Resend</button>
            </p>
          </motion.div>
        )}
      </div>
      
      <Button
        size="lg"
        fullWidth
        onClick={handlePhoneSubmit}
        disabled={!phoneNumber || verificationCode.length !== 6}
        loading={isSubmitting}
      >
        Verify Phone
      </Button>
    </motion.div>
  );
  
  const renderEmail = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <button
        onClick={() => setCurrentStep('phone')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>
      
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
        <Mail className="w-8 h-8 text-green-600" />
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Verify Email Address</h2>
      <p className="text-gray-600 mb-6">
        We'll send a verification link to your email
      </p>
      
      <div className="space-y-4 mb-6">
        <Input
          label="Email Address"
          type="email"
          placeholder="your.email@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        
        {email && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <Input
              label="Verification Code"
              type="text"
              placeholder="Enter 6-digit code"
              value={emailCode}
              onChange={(e) => setEmailCode(e.target.value)}
              maxLength={6}
            />
            <p className="text-sm text-gray-600 mt-2">
              Didn't receive code?{' '}
              <button className="text-[#16A696] font-medium">Resend</button>
            </p>
          </motion.div>
        )}
      </div>
      
      <Button
        size="lg"
        fullWidth
        onClick={handleEmailSubmit}
        disabled={!email || emailCode.length !== 6}
        loading={isSubmitting}
      >
        Verify Email
      </Button>
    </motion.div>
  );
  
  const renderIdUpload = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
    >
      <button
        onClick={() => setCurrentStep('email')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>
      
      <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
        <Upload className="w-8 h-8 text-purple-600" />
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Upload Government ID</h2>
      <p className="text-gray-600 mb-6">
        For full verification, upload a clear photo of your valid ID
      </p>
      
      <Card className="mb-6 bg-blue-50 border-blue-200">
        <div className="text-sm text-blue-800">
          <p className="font-semibold mb-2">Accepted IDs:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Philippine Passport</li>
            <li>Driver's License</li>
            <li>PhilSys ID / National ID</li>
            <li>SSS / GSIS ID</li>
            <li>Voter's ID</li>
          </ul>
        </div>
      </Card>
      
      <div className="mb-6">
        <input
          type="file"
          id="id-upload"
          accept="image/*"
          onChange={(e) => setIdFile(e.target.files?.[0] || null)}
          className="hidden"
        />
        <label
          htmlFor="id-upload"
          className="block w-full p-8 border-2 border-dashed border-gray-300 rounded-2xl text-center cursor-pointer hover:border-[#16A696] hover:bg-gray-50 transition-colors"
        >
          {idFile ? (
            <div>
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
              <p className="font-medium text-gray-900">{idFile.name}</p>
              <p className="text-sm text-gray-600 mt-1">Click to change</p>
            </div>
          ) : (
            <div>
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="font-medium text-gray-900">Upload ID Photo</p>
              <p className="text-sm text-gray-600 mt-1">Click to browse files</p>
            </div>
          )}
        </label>
      </div>
      
      <Button
        size="lg"
        fullWidth
        onClick={handleIdSubmit}
        disabled={!idFile}
        loading={isSubmitting}
      >
        Submit for Review
      </Button>
      
      <p className="text-xs text-gray-600 text-center mt-4">
        Your ID will be reviewed within 24-48 hours. We keep your data secure and private.
      </p>
    </motion.div>
  );
  
  const renderComplete = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
        className="w-24 h-24 bg-gradient-to-br from-green-400 to-green-500 rounded-full flex items-center justify-center mb-6"
      >
        <CheckCircle className="w-16 h-16 text-white" />
      </motion.div>
      
      <h2 className="text-3xl font-bold text-gray-900 mb-3">Verification Complete!</h2>
      <p className="text-gray-600 mb-8 max-w-md">
        Your documents are being reviewed. You'll receive a notification once your account is fully verified.
      </p>
      
      <Card className="mb-8 bg-green-50 border-green-200">
        <div className="flex items-start gap-3">
          <Shield className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
          <div className="text-left">
            <h4 className="font-semibold text-green-900 mb-1">Benefits of Verification</h4>
            <ul className="text-sm text-green-800 space-y-1">
              <li>• 3x more profile views</li>
              <li>• Priority in search results</li>
              <li>• Access to premium clients</li>
              <li>• Verification badge on profile</li>
            </ul>
          </div>
        </div>
      </Card>
      
      <Button
        size="lg"
        fullWidth
        onClick={onComplete}
      >
        Continue to App
      </Button>
    </motion.div>
  );
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="bg-white shadow-sm">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-gray-600">
              Step {currentStepIndex + 1} of {steps.length}
            </h3>
            <button
              onClick={onSkip}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              Skip
            </button>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-[#16A696] to-[#0E7A6F]"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercentage}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      </div>
      
      <div className="flex-1 max-w-2xl w-full mx-auto px-6 py-8">
        <AnimatePresence mode="wait">
          {currentStep === 'intro' && renderIntro()}
          {currentStep === 'phone' && renderPhone()}
          {currentStep === 'email' && renderEmail()}
          {currentStep === 'id' && renderIdUpload()}
          {currentStep === 'complete' && renderComplete()}
        </AnimatePresence>
      </div>
    </div>
  );
};
