import React from 'react';
import { Type, Hand, Eye } from 'lucide-react';
import { useAccessibility, TextSize, SwipeMode } from '../../context/AccessibilityContext';
import { LogoBadge } from '../ui/Logo';

export const AccessibilitySettings: React.FC = () => {
  const { textSize, swipeMode, highContrast, setTextSize, setSwipeMode, setHighContrast } = useAccessibility();

  return (
    <div data-presence="operational" className="min-h-screen bg-bg p-6 font-body text-i0">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <LogoBadge size={36} className="mb-3" />
          <h1 className="font-brand text-[26px] font-bold tracking-[-0.02em] text-i0 mb-2">Accessibility Settings</h1>
          <p className="text-i2">Mga Setting para sa Accessibility</p>
        </div>

        {/* Text Size */}
        <div className="rounded-card border border-line bg-wh p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-d5 rounded-full flex items-center justify-center">
              <Type className="w-5 h-5 text-d60" />
            </div>
            <div>
              <h3 className="font-brand font-semibold text-i0">Laki ng Teksto</h3>
              <p className="text-sm text-i2">Text Size</p>
            </div>
          </div>
          
          <div className="space-y-2">
            {(['normal', 'large', 'xlarge'] as TextSize[]).map((size) => (
              <button
                key={size}
                onClick={() => setTextSize(size)}
                className={`min-h-[44px] w-full rounded-xl px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 ${
                  textSize === size
                    ? 'bg-d60 text-wh'
                    : 'bg-bg text-i0 hover:bg-d5'
                }`}
              >
                <div className={`${
                  size === 'normal' ? 'text-base' : size === 'large' ? 'text-lg' : 'text-xl'
                }`}>
                  {size === 'normal' && 'Normal (16px) - Default'}
                  {size === 'large' && 'Malaki / Large (20px) - Recommended 50+'}
                  {size === 'xlarge' && 'Napakalalaki / Extra Large (24px)'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Swipe Mode */}
        <div className="rounded-card border border-line bg-wh p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-pos-bg rounded-full flex items-center justify-center">
              <Hand className="w-5 h-5 text-pos" />
            </div>
            <div>
              <h3 className="font-brand font-semibold text-i0">Paraan ng Pagpili</h3>
              <p className="text-sm text-i2">How to Choose Profiles</p>
            </div>
          </div>
          
          <div className="space-y-2">
            <button
              onClick={() => setSwipeMode('gesture')}
              className={`min-h-[44px] w-full rounded-xl px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 ${
                swipeMode === 'gesture'
                  ? 'bg-d60 text-wh'
                  : 'bg-bg text-i0 hover:bg-d5'
              }`}
            >
              <div className="font-medium mb-1">Swipe Gesture</div>
              <div className="text-sm opacity-80">
                Swipe left to skip, right to like
              </div>
            </button>
            
            <button
              onClick={() => setSwipeMode('buttons')}
              className={`min-h-[44px] w-full rounded-xl px-4 py-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 ${
                swipeMode === 'buttons'
                  ? 'bg-d60 text-wh'
                  : 'bg-bg text-i0 hover:bg-d5'
              }`}
            >
              <div className="font-medium mb-1">Malalaking Buttons / Large Buttons</div>
              <div className="text-sm opacity-80">
                Use SKIP or GUSTO buttons — easier for beginners
              </div>
            </button>
          </div>
        </div>

        {/* High Contrast */}
        <div className="rounded-card border border-line bg-wh p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-g10 rounded-full flex items-center justify-center">
                <Eye className="w-5 h-5 text-g60" />
              </div>
              <div>
                <h3 className="font-brand font-semibold text-i0">Mataas na Contrast</h3>
                <p className="text-sm text-i2">High Contrast Mode</p>
              </div>
            </div>
            <button
              onClick={() => setHighContrast(!highContrast)}
              className={`relative min-h-[44px] w-14 rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 ${
                highContrast ? 'bg-d60' : 'bg-i3'
              }`}
            >
              <div
                className={`absolute top-2.5 left-1.5 w-6 h-6 bg-wh rounded-full transition-transform ${
                  highContrast ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <p className="text-sm text-i2 mt-3">
            Makes text and buttons easier to see with stronger colors
          </p>
        </div>

        {/* Preview */}
        <div className="rounded-card border border-line bg-wh p-6 shadow-sm">
          <h3 className="font-brand font-semibold text-i0 mb-4">Preview</h3>
          <div className={`p-4 border-2 rounded-xl ${
            highContrast ? 'border-i0 bg-wh' : 'border-line bg-bg'
          }`}>
            <p className={`${
              textSize === 'normal' ? 'text-base' : textSize === 'large' ? 'text-lg' : 'text-xl'
            } ${
              highContrast ? 'text-i0 font-semibold' : 'text-i1'
            }`}>
              Kumusta! Ako si Juan. Plumber ako na may 15 taon na karanasan.
            </p>
            <p className={`mt-2 ${
              textSize === 'normal' ? 'text-sm' : textSize === 'large' ? 'text-base' : 'text-lg'
            } ${
              highContrast ? 'text-i0' : 'text-i2'
            }`}>
              Hello! I'm Juan. I'm a plumber with 15 years experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
