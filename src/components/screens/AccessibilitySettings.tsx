import React from 'react';
import { Type, Hand, Eye } from 'lucide-react';
import { useAccessibility, TextSize, SwipeMode } from '../../context/AccessibilityContext';

export const AccessibilitySettings: React.FC = () => {
  const { textSize, swipeMode, highContrast, setTextSize, setSwipeMode, setHighContrast } = useAccessibility();

  return (
    <div className="min-h-screen bg-[#F8F9FA] p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Accessibility Settings</h1>
          <p className="text-gray-600">Mga Setting para sa Accessibility</p>
        </div>

        {/* Text Size */}
        <div className="bg-white rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
              <Type className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Laki ng Teksto</h3>
              <p className="text-sm text-gray-600">Text Size</p>
            </div>
          </div>
          
          <div className="space-y-2">
            {(['normal', 'large', 'xlarge'] as TextSize[]).map((size) => (
              <button
                key={size}
                onClick={() => setTextSize(size)}
                className={`w-full text-left px-4 py-3 rounded-xl transition-colors ${
                  textSize === size
                    ? 'bg-[#16A696] text-white'
                    : 'bg-gray-50 text-gray-900 hover:bg-gray-100'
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
        <div className="bg-white rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <Hand className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Paraan ng Pagpili</h3>
              <p className="text-sm text-gray-600">How to Choose Profiles</p>
            </div>
          </div>
          
          <div className="space-y-2">
            <button
              onClick={() => setSwipeMode('gesture')}
              className={`w-full text-left px-4 py-3 rounded-xl transition-colors ${
                swipeMode === 'gesture'
                  ? 'bg-[#16A696] text-white'
                  : 'bg-gray-50 text-gray-900 hover:bg-gray-100'
              }`}
            >
              <div className="font-medium mb-1">Swipe Gesture</div>
              <div className="text-sm opacity-80">
                Swipe left to skip, right to like
              </div>
            </button>
            
            <button
              onClick={() => setSwipeMode('buttons')}
              className={`w-full text-left px-4 py-3 rounded-xl transition-colors ${
                swipeMode === 'buttons'
                  ? 'bg-[#16A696] text-white'
                  : 'bg-gray-50 text-gray-900 hover:bg-gray-100'
              }`}
            >
              <div className="font-medium mb-1">Malalaking Buttons / Large Buttons</div>
              <div className="text-sm opacity-80">
                Click ❌ SKIP or ✅ GUSTO buttons - Easier for beginners
              </div>
            </button>
          </div>
        </div>

        {/* High Contrast */}
        <div className="bg-white rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <Eye className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Mataas na Contrast</h3>
                <p className="text-sm text-gray-600">High Contrast Mode</p>
              </div>
            </div>
            <button
              onClick={() => setHighContrast(!highContrast)}
              className={`relative w-14 h-8 rounded-full transition-colors ${
                highContrast ? 'bg-[#16A696]' : 'bg-gray-300'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-transform ${
                  highContrast ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
          <p className="text-sm text-gray-600 mt-3">
            Makes text and buttons easier to see with stronger colors
          </p>
        </div>

        {/* Preview */}
        <div className="bg-white rounded-2xl p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Preview</h3>
          <div className={`p-4 border-2 rounded-xl ${
            highContrast ? 'border-black bg-white' : 'border-gray-200 bg-gray-50'
          }`}>
            <p className={`${
              textSize === 'normal' ? 'text-base' : textSize === 'large' ? 'text-lg' : 'text-xl'
            } ${
              highContrast ? 'text-black font-semibold' : 'text-gray-700'
            }`}>
              Kumusta! Ako si Juan. Plumber ako na may 15 taon na karanasan.
            </p>
            <p className={`mt-2 ${
              textSize === 'normal' ? 'text-sm' : textSize === 'large' ? 'text-base' : 'text-lg'
            } ${
              highContrast ? 'text-black' : 'text-gray-600'
            }`}>
              Hello! I'm Juan. I'm a plumber with 15 years experience.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
