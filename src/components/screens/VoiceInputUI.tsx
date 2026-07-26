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
      data-presence="immersive"
      className="fixed inset-0 z-50 bg-d90 flex flex-col items-center justify-center p-6 font-body text-wh"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 min-w-11 min-h-11 bg-wh/15 border border-wh/20 rounded-full flex items-center justify-center hover:bg-wh/25"
      >
        <X className="w-6 h-6 text-wh" />
      </button>
      
      {onLanguageChange && (
        <div className="absolute top-4 left-4">
          <button
            onClick={() => setShowLanguageMenu(!showLanguageMenu)}
            className="min-h-11 flex items-center gap-2 px-4 py-2 bg-wh/15 border border-wh/20 rounded-full text-wh hover:bg-wh/25"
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
              className="absolute top-full mt-2 left-0 bg-wh rounded-[20px] shadow-toast border border-line overflow-hidden"
            >
              {languageOptions.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    onLanguageChange(lang.code);
                    setShowLanguageMenu(false);
                  }}
                  className="w-full min-h-11 px-4 py-3 text-left hover:bg-d5 flex items-center gap-3"
                >
                  <span className="text-2xl">{lang.flag}</span>
                  <span className="text-sm font-medium text-i0">{lang.label}</span>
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
          <h1 className="text-[34px] font-brand font-extrabold tracking-[-0.04em] text-wh mb-2">
            {isListening ? 'Listening...' : 'Voice Search'}
          </h1>
          <p className="text-wh/80">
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
                ? 'bg-neg hover:bg-neg'
                : 'bg-wh hover:scale-105'
            }`}
          >
            <Mic
              className={`w-16 h-16 ${
                isListening ? 'text-wh' : 'text-d60'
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
                  className="w-1 bg-wh rounded-full"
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
              <div className="bg-wh/10 border border-wh/20 rounded-[28px] p-6">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Volume2 className="w-5 h-5 text-wh" />
                  <span className="text-wh/80 text-sm font-medium">Transcript:</span>
                </div>
                <p className="text-2xl font-brand font-semibold text-wh">{transcript}</p>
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
              className="min-h-11 bg-a50 text-wh hover:bg-a60 shadow-apoy rounded-2xl"
            >
              Use This Search
            </Button>
            <Button
              size="md"
              fullWidth
              variant="ghost"
              onClick={handleStartListening}
              className="min-h-11 text-wh hover:bg-wh/10"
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
            <p className="text-wh/60 text-sm mb-3">Try saying:</p>
            <div className="space-y-2">
              {examplePhrases.map((phrase, index) => (
                <button
                  key={index}
                  onClick={() => setTranscript(phrase)}
                  className="w-full min-h-11 px-4 py-2 bg-wh/10 hover:bg-wh/20 border border-wh/15 rounded-xl text-wh text-sm transition-colors"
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
          className="mt-8 text-wh/60 text-xs"
        >
          <p>Tip: Speak the skill or service you are looking for</p>
        </motion.div>
      </div>
    </motion.div>
  );
};
