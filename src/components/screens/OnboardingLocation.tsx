import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Loader2 } from 'lucide-react';
import { Button, Input } from '../ui';

interface OnboardingLocationProps {
  onFinish: (location: { latitude: number; longitude: number; address: string }) => void;
}

export const OnboardingLocation: React.FC<OnboardingLocationProps> = ({ onFinish }) => {
  const [loading, setLoading] = useState(false);
  const [manualEntry, setManualEntry] = useState(false);
  const [address, setAddress] = useState('');
  const [detectedLocation, setDetectedLocation] = useState<string | null>(null);
  
  const handleUseMyLocation = async () => {
    setLoading(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });
      
      const { latitude, longitude } = position.coords;
      
      // Simulated reverse geocoding (in production, use actual API)
      const simulatedAddress = 'Cebu City, Philippines';
      setDetectedLocation(simulatedAddress);
      
      setTimeout(() => {
        onFinish({ latitude, longitude, address: simulatedAddress });
      }, 500);
    } catch (error) {
      console.error('Location error:', error);
      setManualEntry(true);
    } finally {
      setLoading(false);
    }
  };
  
  const handleManualSubmit = () => {
    if (address.trim()) {
      // Simulated geocoding
      onFinish({
        latitude: 10.3157,
        longitude: 123.8854,
        address: address.trim(),
      });
    }
  };
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col p-6">
      {/* Progress Indicator */}
      <div className="mb-6">
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#16A696]" />
          <div className="w-2 h-2 rounded-full bg-[#16A696]" />
          <div className="w-2 h-2 rounded-full bg-[#16A696]" />
        </div>
        <p className="text-center text-sm text-gray-500 mt-2">Step 3 of 3</p>
      </div>
      
      {/* Header */}
      <motion.div 
        className="text-center mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-gray-900 mb-1">
          Your area?
        </h1>
        <p className="text-gray-600 text-sm">
          We'll show you workers nearby
        </p>
      </motion.div>
      
      {/* Map Preview */}
      <motion.div 
        className="mb-8 rounded-2xl overflow-hidden shadow-lg h-48 bg-gray-200 relative"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
      >
        {/* Simulated map - in production, use real map */}
        <div className="w-full h-full bg-gradient-to-br from-blue-100 to-green-100 flex items-center justify-center">
          <MapPin className="w-12 h-12 text-[#16A696]" />
        </div>
        {detectedLocation && (
          <div className="absolute bottom-0 left-0 right-0 bg-white/95 backdrop-blur p-3">
            <p className="text-sm font-medium text-gray-900">{detectedLocation}</p>
          </div>
        )}
      </motion.div>
      
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full">
        {!manualEntry ? (
          <>
            {/* Use My Location Button */}
            <Button
              size="lg"
              fullWidth
              onClick={handleUseMyLocation}
              loading={loading}
              icon={!loading && <MapPin className="w-5 h-5" />}
              className="mb-4"
            >
              Use My Location
            </Button>
            
            {/* Manual Entry Link */}
            <button
              onClick={() => setManualEntry(true)}
              className="text-gray-600 hover:text-gray-900 text-sm underline"
            >
              Or enter manually
            </button>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Manual Address Input */}
            <Input
              label="City / Barangay"
              placeholder="e.g., Lahug, Cebu City"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              icon={<MapPin className="w-5 h-5" />}
              className="mb-4"
            />
            
            <Button
              size="lg"
              fullWidth
              onClick={handleManualSubmit}
              disabled={!address.trim()}
            >
              Continue
            </Button>
            
            <button
              onClick={() => setManualEntry(false)}
              className="mt-4 text-gray-600 hover:text-gray-900 text-sm underline w-full"
            >
              Back to auto-detect
            </button>
          </motion.div>
        )}
      </div>
      
      {/* Finish Setup Button (Alternative) */}
      {detectedLocation && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-auto"
        >
          <Button
            size="lg"
            fullWidth
            onClick={() => onFinish({
              latitude: 10.3157,
              longitude: 123.8854,
              address: detectedLocation,
            })}
            className="max-w-md mx-auto"
          >
            Finish Setup
          </Button>
        </motion.div>
      )}
    </div>
  );
};
