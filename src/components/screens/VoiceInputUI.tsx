import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, X, Volume2, Languages } from 'lucide-react';
import { Button, Badge } from '../ui';

interface VoiceInputUIProps {
  onTranscript: (text: string) => void;
  onClose: () => void;
  language?: 'en' | 'tl' | 'ceb';
  onLanguageChange?: (language: 'en' | 'tl' | 'ceb') => void;
}

const languageOptions = [
  { code: 'en' as const, label: 'English', flag: '🇺🇸' },
  { code: 'tl' as const, label: 'Tagalog', flag: '🇵🇭' },
  { code: 'ceb' as const, label: 'Cebuano', flag: '🇵🇭' },
];

const examplePhrases = [
  'I need a plumber',
  'Kailangan ko ng karpintero',
  'Kinahanglan nako og electrician',
];

export const VoiceInputUI: React.FC<VoiceInputUIProps> = ({
  onTranscript,
  onClose,
  language = 'en',
  onLanguageChange,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  
  useEffect(() => {
    if (isListening) {
      const interval = setInterval(() => {
        setAudioLevel(Math.random() * 100);
      }, 100);
      return () => clearInterval(interval);
    } else {
      setAudioLevel(0);
    }
  }, [isListening]);
  
  const handleStartListening = () => {
    setIsListening(true);
    setTranscript('');
    
    setTimeout(() => {
      const phrase = examplePhrases[Math.floor(Math.random() * examplePhrases.length)];
      setTranscript(phrase);
      setIsListening(false);
    }, 3000);
  };
  
  const handleStopListening = () => {
    setIsListening(false);
    if (transcript) {
      onTranscript(transcript);
    }
  };
  
  const handleConfirm = () => {
    if (transcript) {
      onTranscript(transcript);
      onClose();
    }
  };
  
  const selectedLanguage = languageOptions.find(l => l.code === language);
  
  return (
    <motion.div
      className="fixed inset-0 z-50 bg-gradient-to-br from-[#16A696] to-[#0E7A6F] flex flex-col items-center justify-center p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center hover:bg-white/30"
      >
        <X className="w-6 h-6 text-white" />
      </button>
      
      {onLanguageChange && (
        <div className="absolute top-4 left-4">
          <button
            onClick={() => setShowLanguageMenu(!showLanguageMenu)}
            className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur rounded-full text-white hover:bg-white/30"
          >
            <Languages className="w-5 h-5" />
            <span className="text-sm font-medium">
              {selectedLanguage?.flag} {selectedLanguage?.label}
            </span>
          </button>
          
          {showLanguageMenu && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-full mt-2 left-0 bg-white rounded-xl shadow-xl overflow-hidden"
            >
              {languageOptions.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    onLanguageChange(lang.code);
                    setShowLanguageMenu(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center gap-3"
                >
                  <span className="text-2xl">{lang.flag}</span>
                  <span className="text-sm font-medium text-gray-900">{lang.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>
      )}
      
      <div className="max-w-md w-full text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2">
            {isListening ? 'Listening...' : 'Voice Search'}
          </h1>
          <p className="text-white/80">
            {isListening
              ? 'Speak clearly to search'
              : 'Tap the microphone to start'}
          </p>
        </motion.div>
        
        <motion.div
          className="mb-8 flex justify-center"
          animate={{
            scale: isListening ? [1, 1.05, 1] : 1,
          }}
          transition={{
            duration: 1,
            repeat: isListening ? Infinity : 0,
          }}
        >
          <button
            onClick={isListening ? handleStopListening : handleStartListening}
            className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl transition-all ${
              isListening
                ? 'bg-red-500 hover:bg-red-600'
                : 'bg-white hover:scale-105'
            }`}
          >
            <Mic
              className={`w-16 h-16 ${
                isListening ? 'text-white' : 'text-[#16A696]'
              }`}
            />
          </button>
        </motion.div>
        
        <AnimatePresence>
          {isListening && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 h-16 mb-8"
            >
              {Array.from({ length: 20 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="w-1 bg-white rounded-full"
                  animate={{
                    height: [
                      '8px',
                      `${Math.random() * 60 + 8}px`,
                      '8px',
                    ],
                  }}
                  transition={{
                    duration: 0.5 + Math.random() * 0.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        
        <AnimatePresence>
          {transcript && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8"
            >
              <div className="bg-white/20 backdrop-blur rounded-2xl p-6">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Volume2 className="w-5 h-5 text-white" />
                  <span className="text-white/80 text-sm font-medium">Transcript:</span>
                </div>
                <p className="text-2xl font-semibold text-white">{transcript}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {transcript && !isListening && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <Button
              size="lg"
              fullWidth
              onClick={handleConfirm}
              className="bg-white text-[#16A696] hover:bg-gray-50 shadow-xl"
            >
              Use This Search
            </Button>
            <Button
              size="md"
              fullWidth
              variant="ghost"
              onClick={handleStartListening}
              className="text-white hover:bg-white/10"
            >
              Try Again
            </Button>
          </motion.div>
        )}
        
        {!isListening && !transcript && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-12"
          >
            <p className="text-white/60 text-sm mb-3">Try saying:</p>
            <div className="space-y-2">
              {examplePhrases.map((phrase, index) => (
                <button
                  key={index}
                  onClick={() => setTranscript(phrase)}
                  className="w-full px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur rounded-xl text-white text-sm transition-colors"
                >
                  &quot;{phrase}&quot;
                </button>
              ))}
            </div>
          </motion.div>
        )}
        
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-white/60 text-xs"
        >
          <p>💡 Tip: Speak the skill or service you are looking for</p>
        </motion.div>
      </div>
    </motion.div>
  );
};
