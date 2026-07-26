import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';
import { LogoBadge } from '../ui/Logo';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  position: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  };
  pointerPosition: 'top' | 'bottom' | 'left' | 'right';
  highlightArea?: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
    width: string;
    height: string;
  };
}

const tutorialSteps: TutorialStep[] = [
  {
    id: 'swipe',
    title: 'Swipe to Match',
    description: 'Swipe right to like, left to pass. Or use the buttons below!',
    position: { top: '50%', left: '50%' },
    pointerPosition: 'bottom',
    highlightArea: {
      top: '30%',
      left: '10%',
      width: '80%',
      height: '40%',
    },
  },
  {
    id: 'profile',
    title: 'View Full Profile',
    description: 'Tap the card to see skills, reviews, and portfolio',
    position: { top: '25%', left: '50%' },
    pointerPosition: 'bottom',
    highlightArea: {
      top: '20%',
      left: '15%',
      width: '70%',
      height: '35%',
    },
  },
  {
    id: 'filters',
    title: 'Filter Your Search',
    description: 'Customize by skills, distance, price, and availability',
    position: { top: '10%', right: '5%' },
    pointerPosition: 'top',
    highlightArea: {
      top: '3%',
      right: '3%',
      width: '48px',
      height: '48px',
    },
  },
  {
    id: 'matches',
    title: 'View Your Matches',
    description: 'When you both like each other, start chatting!',
    position: { bottom: '15%', left: '50%' },
    pointerPosition: 'bottom',
    highlightArea: {
      bottom: '2%',
      left: '40%',
      width: '20%',
      height: '60px',
    },
  },
  {
    id: 'browse',
    title: 'Browse All Workers',
    description: 'Switch to grid or map view for a different experience',
    position: { bottom: '15%', left: '25%' },
    pointerPosition: 'bottom',
    highlightArea: {
      bottom: '2%',
      left: '20%',
      width: '20%',
      height: '60px',
    },
  },
];

interface TutorialOverlayProps {
  onComplete: () => void;
  onSkip: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ onComplete, onSkip }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const currentStep = tutorialSteps[currentStepIndex];
  const isLastStep = currentStepIndex === tutorialSteps.length - 1;
  
  const handleNext = () => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStepIndex(currentStepIndex + 1);
    }
  };
  
  return (
    <div data-presence="focused" className="fixed inset-0 z-50 font-body">
      <div className="absolute inset-0">
        <svg className="w-full h-full">
          <defs>
            <mask id="tutorial-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="var(--color-wh)" />
              {currentStep.highlightArea && (
                <rect
                  x={currentStep.highlightArea.left}
                  y={currentStep.highlightArea.top}
                  width={currentStep.highlightArea.width}
                  height={currentStep.highlightArea.height}
                  rx="20"
                  fill="var(--color-d90)"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="var(--color-d90)"
            opacity="1"
            mask="url(#tutorial-mask)"
          />
        </svg>
      </div>
      
      {currentStep.highlightArea && (
        <motion.div
          className="absolute border-2 border-a40 rounded-[20px] pointer-events-none"
          style={{
            top: currentStep.highlightArea.top,
            left: currentStep.highlightArea.left,
            width: currentStep.highlightArea.width,
            height: currentStep.highlightArea.height,
          }}
          animate={{
            scale: [1, 1.05, 1],
            opacity: [0.5, 0.8, 0.5],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}
      
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.3 }}
          className="absolute max-w-sm w-[calc(100%-48px)] bg-wh rounded-[20px] border border-line p-6 shadow-toast"
          style={{
            top: currentStep.position.top,
            bottom: currentStep.position.bottom,
            left: currentStep.position.left,
            right: currentStep.position.right,
            transform:
              currentStep.position.left === '50%'
                ? 'translateX(-50%)'
                : currentStep.position.top === '50%'
                ? 'translateY(-50%)'
                : undefined,
          }}
        >
          <div
            className="absolute w-4 h-4 bg-wh rotate-45"
            style={{
              top:
                currentStep.pointerPosition === 'top'
                  ? '-8px'
                  : currentStep.pointerPosition === 'bottom'
                  ? undefined
                  : '50%',
              bottom: currentStep.pointerPosition === 'bottom' ? '-8px' : undefined,
              left:
                currentStep.pointerPosition === 'left'
                  ? '-8px'
                  : currentStep.pointerPosition === 'right'
                  ? undefined
                  : '50%',
              right: currentStep.pointerPosition === 'right' ? '-8px' : undefined,
              transform:
                currentStep.pointerPosition === 'left' || currentStep.pointerPosition === 'right'
                  ? 'translateY(-50%)'
                  : 'translateX(-50%)',
            }}
          />
          
          <button
            onClick={onSkip}
            className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center hover:bg-bg rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
            aria-label="Close tutorial"
          >
            <X className="w-5 h-5 text-i2" />
          </button>
          
          <div className="pr-8">
            <LogoBadge size={32} className="mb-4" />
            <h3 className="font-brand text-xl font-bold tracking-[-0.02em] text-i0 mb-2">{currentStep.title}</h3>
            <p className="font-body text-i2 mb-4">{currentStep.description}</p>
            
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {tutorialSteps.map((_, index) => (
                  <div
                    key={index}
                    className={`w-2 h-2 rounded-full ${
                      index === currentStepIndex ? 'bg-d60 w-6' : 'bg-line'
                    }`}
                  />
                ))}
              </div>
              
              <button
                type="button"
                onClick={handleNext}
                className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-a50 px-4 py-2 font-body text-sm font-bold text-wh shadow-apoy transition-colors hover:bg-a60 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
              >
                {isLastStep ? 'Got it!' : 'Next'}
                {!isLastStep && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      
      <button
        onClick={onSkip}
        className="absolute bottom-8 left-1/2 min-h-11 -translate-x-1/2 px-6 py-2 font-body text-wh hover:text-wh/80 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
      >
        Skip Tutorial
      </button>
    </div>
  );
};
