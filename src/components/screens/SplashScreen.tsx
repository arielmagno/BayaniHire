import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../ui';

interface SplashScreenProps {
  onContinue: () => void;
  onLanguageSelect: (lang: string) => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue, onLanguageSelect }) => {
  const [language, setLanguage] = useState('en');
  
  const languages = [
    { code: 'en', label: 'English' },
    { code: 'tl', label: 'Tagalog' },
    { code: 'ceb', label: 'Cebuano' },
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#16A696] to-[#0E7A6F] flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-10 w-32 h-32 bg-white rounded-full blur-3xl" />
        <div className="absolute bottom-32 right-10 w-40 h-40 bg-white rounded-full blur-3xl" />
      </div>
      
      {/* Content */}
      <motion.div 
        className="relative z-10 flex flex-col items-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        {/* Logo */}
        <motion.div 
          className="mb-8"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center shadow-2xl">
            <span className="text-5xl font-bold text-[#16A696]">B</span>
          </div>
        </motion.div>
        
        {/* Brand Name */}
        <motion.h1 
          className="text-5xl font-bold text-white mb-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          BayaniHire
        </motion.h1>
        
        {/* Tagline */}
        <motion.p 
          className="text-xl text-white/90 text-center mb-12 max-w-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          Connect with Skilled Workers Nearby
        </motion.p>
        
        {/* Get Started Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="w-full max-w-sm"
        >
          <Button
            size="lg"
            fullWidth
            onClick={onContinue}
            className="bg-white text-[#16A696] hover:bg-gray-50 shadow-xl text-lg h-14"
          >
            Get Started
          </Button>
        </motion.div>
        
        {/* Language Selector */}
        <motion.div 
          className="mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <div className="flex gap-3">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  setLanguage(lang.code);
                  onLanguageSelect(lang.code);
                }}
                className={`
                  px-4 py-2 rounded-full text-sm font-medium transition-all
                  ${language === lang.code 
                    ? 'bg-white text-[#16A696]' 
                    : 'bg-white/20 text-white hover:bg-white/30'
                  }
                `}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </motion.div>
        
        {/* Version */}
        <motion.p 
          className="absolute bottom-8 text-white/60 text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
        >
          v1.0.0
        </motion.p>
      </motion.div>
    </div>
  );
};
