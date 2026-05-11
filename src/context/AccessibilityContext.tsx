import React, { createContext, useContext, useState, ReactNode } from 'react';

export type TextSize = 'normal' | 'large' | 'xlarge';
export type SwipeMode = 'gesture' | 'buttons';

interface AccessibilitySettings {
  textSize: TextSize;
  swipeMode: SwipeMode;
  highContrast: boolean;
  setTextSize: (size: TextSize) => void;
  setSwipeMode: (mode: SwipeMode) => void;
  setHighContrast: (enabled: boolean) => void;
}

const AccessibilityContext = createContext<AccessibilitySettings | null>(null);

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return context;
};

interface AccessibilityProviderProps {
  children: ReactNode;
}

export const AccessibilityProvider: React.FC<AccessibilityProviderProps> = ({ children }) => {
  const [textSize, setTextSize] = useState<TextSize>('normal');
  const [swipeMode, setSwipeMode] = useState<SwipeMode>('gesture');
  const [highContrast, setHighContrast] = useState(false);

  const value: AccessibilitySettings = {
    textSize,
    swipeMode,
    highContrast,
    setTextSize,
    setSwipeMode,
    setHighContrast,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
};
