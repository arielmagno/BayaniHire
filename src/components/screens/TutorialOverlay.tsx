import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';
import { Button } from '../ui';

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
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0">
        <svg className="w-full h-full">
          <defs>
            <mask id="tutorial-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {currentStep.highlightArea && (
                <rect
                  x={currentStep.highlightArea.left}
                  y={currentStep.highlightArea.top}
                  width={currentStep.highlightArea.width}
                  height={currentStep.highlightArea.height}
                  rx="20"
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="black"
            opacity="0.8"
            mask="url(#tutorial-mask)"
          />
        </svg>
      </div>
      
      {currentStep.highlightArea && (
        <motion.div
          className="absolute border-4 border-white rounded-3xl pointer-events-none"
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
          className="absolute max-w-sm w-[calc(100%-48px)] bg-white rounded-2xl p-6 shadow-2xl"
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
            className="absolute w-4 h-4 bg-white rotate-45"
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
            className="absolute top-4 right-4 p-1 hover:bg-gray-100 rounded-full"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
          
          <div className="pr-8">
            <h3 className="text-xl font-bold text-gray-900 mb-2">{currentStep.title}</h3>
            <p className="text-gray-600 mb-4">{currentStep.description}</p>
            
            <div className="flex items-center justify-between">
              <div className="flex gap-1">
                {tutorialSteps.map((_, index) => (
                  <div
                    key={index}
                    className={`w-2 h-2 rounded-full ${
                      index === currentStepIndex ? 'bg-[#16A696] w-6' : 'bg-gray-300'
                    }`}
                  />
                ))}
              </div>
              
              <Button
                size="sm"
                onClick={handleNext}
                icon={!isLastStep ? <ArrowRight className="w-4 h-4" /> : undefined}
              >
                {isLastStep ? 'Got it!' : 'Next'}
              </Button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      
      <button
        onClick={onSkip}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-2 text-white hover:text-white/80 font-medium underline"
      >
        Skip Tutorial
      </button>
    </div>
  );
};
