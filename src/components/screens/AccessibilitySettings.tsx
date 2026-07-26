import { Eye, Hand, Type } from 'lucide-react';
import React from 'react';
import {
  TextSize,
  SwipeMode,
  useAccessibility,
} from '../../context/AccessibilityContext';
import { ToggleSwitch } from '../ui/ToggleSwitch';

interface AccessibilitySettingsProps {
  /** When true, skip the page title (parent already provides BrandScreenHeader). */
  embedded?: boolean;
}

export const AccessibilitySettings: React.FC<AccessibilitySettingsProps> = ({
  embedded = false,
}) => {
  const { textSize, swipeMode, highContrast, setTextSize, setSwipeMode, setHighContrast } =
    useAccessibility();

  return (
    <div
      data-presence={embedded ? undefined : 'operational'}
      className={`bg-bg font-body text-i0 ${embedded ? 'p-4 pb-28' : 'min-h-screen p-6'}`}
    >
      <div className="mx-auto max-w-2xl space-y-4">
        {!embedded && (
          <div>
            <h1 className="mb-2 font-brand text-[26px] font-bold tracking-[-0.02em] text-i0">
              Accessibility Settings
            </h1>
            <p className="text-i2">Mga Setting para sa Accessibility</p>
          </div>
        )}

        <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-d5">
              <Type className="h-5 w-5 text-d60" aria-hidden />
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
                type="button"
                onClick={() => setTextSize(size)}
                className={`min-h-11 w-full rounded-xl px-4 py-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
                  textSize === size ? 'bg-d60 text-wh' : 'bg-bg text-i0 hover:bg-d5'
                }`}
              >
                <div
                  className={
                    size === 'normal' ? 'text-base' : size === 'large' ? 'text-lg' : 'text-xl'
                  }
                >
                  {size === 'normal' && 'Normal (16px) - Default'}
                  {size === 'large' && 'Malaki / Large (20px) - Recommended 50+'}
                  {size === 'xlarge' && 'Napakalalaki / Extra Large (24px)'}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pos-bg">
              <Hand className="h-5 w-5 text-pos" aria-hidden />
            </div>
            <div>
              <h3 className="font-brand font-semibold text-i0">Paraan ng Pagpili</h3>
              <p className="text-sm text-i2">How to Choose Profiles</p>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSwipeMode('gesture' as SwipeMode)}
              className={`min-h-11 w-full rounded-xl px-4 py-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
                swipeMode === 'gesture' ? 'bg-d60 text-wh' : 'bg-bg text-i0 hover:bg-d5'
              }`}
            >
              <div className="mb-1 font-medium">Swipe Gesture</div>
              <div className="text-sm opacity-80">Swipe left to skip, right to like</div>
            </button>

            <button
              type="button"
              onClick={() => setSwipeMode('buttons' as SwipeMode)}
              className={`min-h-11 w-full rounded-xl px-4 py-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
                swipeMode === 'buttons' ? 'bg-d60 text-wh' : 'bg-bg text-i0 hover:bg-d5'
              }`}
            >
              <div className="mb-1 font-medium">Malalaking Buttons / Large Buttons</div>
              <div className="text-sm opacity-80">
                Use SKIP or GUSTO buttons — easier for beginners
              </div>
            </button>
          </div>
        </div>

        <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-g10">
                <Eye className="h-5 w-5 text-g60" aria-hidden />
              </div>
              <div>
                <h3 className="font-brand font-semibold text-i0">Mataas na Contrast</h3>
                <p className="text-sm text-i2">High Contrast Mode</p>
              </div>
            </div>
            <ToggleSwitch
              checked={highContrast}
              onChange={setHighContrast}
              label="High contrast"
            />
          </div>
          <p className="mt-3 text-sm text-i2">
            Makes text and buttons easier to see with stronger colors
          </p>
        </div>

        <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
          <h3 className="mb-4 font-brand font-semibold text-i0">Preview</h3>
          <div
            className={`rounded-xl border-2 p-4 ${
              highContrast ? 'border-i0 bg-wh' : 'border-line bg-bg'
            }`}
          >
            <p
              className={`${
                textSize === 'normal' ? 'text-base' : textSize === 'large' ? 'text-lg' : 'text-xl'
              } ${highContrast ? 'font-semibold text-i0' : 'text-i1'}`}
            >
              Kumusta! Ako si Juan. Plumber ako na may 15 taon na karanasan.
            </p>
            <p
              className={`mt-2 ${
                textSize === 'normal' ? 'text-sm' : textSize === 'large' ? 'text-base' : 'text-lg'
              } ${highContrast ? 'text-i0' : 'text-i2'}`}
            >
              Hello! I&apos;m Juan. I&apos;m a plumber with 15 years experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
