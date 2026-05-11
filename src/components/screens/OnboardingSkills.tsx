import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, Check, Plus, X } from 'lucide-react';
import { Button } from '../ui';

interface OnboardingSkillsProps {
  onContinue: (skills: string[]) => void;
  onBack?: () => void;
  onVoiceInput?: () => void;
}

const skillCategories = [
  // Construction & Trades
  { id: 'plumbing', label: 'Plumbing', emoji: '🔧' },
  { id: 'electrical', label: 'Electrical', emoji: '⚡' },
  { id: 'carpentry', label: 'Carpentry', emoji: '🪚' },
  { id: 'masonry', label: 'Masonry', emoji: '🧱' },
  { id: 'painting', label: 'Painting', emoji: '🎨' },
  { id: 'welding', label: 'Welding', emoji: '🔥' },
  { id: 'roofing', label: 'Roofing', emoji: '🏠' },
  { id: 'tiling', label: 'Tiling', emoji: '🟫' },
  { id: 'flooring', label: 'Flooring', emoji: '📐' },
  
  // Technical Services
  { id: 'aircon', label: 'Aircon', emoji: '❄️' },
  { id: 'appliance', label: 'Appliance Repair', emoji: '🔌' },
  { id: 'it', label: 'IT/Computer', emoji: '💻' },
  { id: 'cctv', label: 'CCTV Install', emoji: '📹' },
  { id: 'solar', label: 'Solar Panels', emoji: '☀️' },
  { id: 'generator', label: 'Generator Repair', emoji: '⚙️' },
  
  // Home Services
  { id: 'cleaning', label: 'Cleaning', emoji: '🧹' },
  { id: 'pest', label: 'Pest Control', emoji: '🐛' },
  { id: 'gardening', label: 'Gardening', emoji: '🌱' },
  { id: 'laundry', label: 'Laundry', emoji: '👕' },
  { id: 'cooking', label: 'Cooking', emoji: '👨‍🍳' },
  
  // Care Services
  { id: 'nanny', label: 'Nanny', emoji: '👶' },
  { id: 'elderly', label: 'Elderly Care', emoji: '👴' },
  { id: 'pet', label: 'Pet Care', emoji: '🐕' },
  { id: 'massage', label: 'Massage', emoji: '💆' },
  
  // Professional Services
  { id: 'tutoring', label: 'Tutoring', emoji: '📚' },
  { id: 'accounting', label: 'Accounting', emoji: '📊' },
  { id: 'legal', label: 'Legal', emoji: '⚖️' },
  { id: 'design', label: 'Design', emoji: '🎨' },
  { id: 'photography', label: 'Photography', emoji: '📸' },
  { id: 'videography', label: 'Videography', emoji: '🎥' },
  
  // Beauty & Wellness
  { id: 'beauty', label: 'Beauty/Hair', emoji: '💇' },
  { id: 'makeup', label: 'Makeup', emoji: '💄' },
  { id: 'nails', label: 'Nails', emoji: '💅' },
  { id: 'spa', label: 'Spa Services', emoji: '🧖' },
  
  // Transportation & Logistics
  { id: 'moving', label: 'Moving', emoji: '📦' },
  { id: 'delivery', label: 'Delivery', emoji: '🚚' },
  { id: 'driver', label: 'Driver', emoji: '🚗' },
  
  // Specialized
  { id: 'mechanic', label: 'Mechanic', emoji: '🔧' },
  { id: 'locksmith', label: 'Locksmith', emoji: '🔑' },
  { id: 'security', label: 'Security', emoji: '👮' },
  { id: 'event', label: 'Event Planning', emoji: '🎉' },
  { id: 'catering', label: 'Catering', emoji: '🍽️' },
];

export const OnboardingSkills: React.FC<OnboardingSkillsProps> = ({ onContinue, onBack, onVoiceInput }) => {
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [customSkills, setCustomSkills] = useState<string[]>([]);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  
  const toggleSkill = (skillId: string) => {
    setSelectedSkills(prev =>
      prev.includes(skillId)
        ? prev.filter(id => id !== skillId)
        : [...prev, skillId]
    );
  };
  
  const addCustomSkill = () => {
    const trimmed = customSkillInput.trim();
    if (trimmed && !customSkills.includes(trimmed)) {
      setCustomSkills(prev => [...prev, trimmed]);
      setCustomSkillInput('');
    }
  };
  
  const removeCustomSkill = (skill: string) => {
    setCustomSkills(prev => prev.filter(s => s !== skill));
  };
  
  const handleNext = () => {
    // Combine preset skills with custom skills
    const allSkills = [
      ...selectedSkills.map(id => skillCategories.find(s => s.id === id)?.label || id),
      ...customSkills
    ];
    
    if (allSkills.length > 0) {
      onContinue(allSkills);
    }
  };
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col p-6">
      {/* Back Button */}
      {onBack && (
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-4"
        >
          ← Back
        </button>
      )}
      
      {/* Progress Indicator */}
      <div className="mb-6">
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#16A696]" />
          <div className="w-2 h-2 rounded-full bg-[#16A696]" />
          <div className="w-2 h-2 rounded-full bg-gray-300" />
        </div>
        <p className="text-center text-sm text-gray-500 mt-2">Step 2 of 3</p>
      </div>
      
      {/* Header */}
      <motion.div 
        className="text-center mb-6"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-gray-900 mb-1">
          What skills?
        </h1>
        <p className="text-gray-600 text-sm">
          Select all that apply
        </p>
      </motion.div>
      
      {/* Voice Input Button */}
      {onVoiceInput && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <Button
            variant="outline"
            fullWidth
            icon={<Mic className="w-5 h-5" />}
            onClick={onVoiceInput}
          >
            Speak your skills
          </Button>
        </motion.div>
      )}
      
      {/* Skills Grid */}
      <div className="flex-1 overflow-y-auto mb-6">
        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          {skillCategories.map((skill, index) => {
            const isSelected = selectedSkills.includes(skill.id);
            return (
              <motion.button
                key={skill.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => toggleSkill(skill.id)}
                className={`
                  relative aspect-square rounded-2xl p-3 flex flex-col items-center justify-center
                  transition-all duration-200 border-2
                  ${isSelected
                    ? 'bg-[#16A696] border-[#16A696] text-white shadow-lg scale-105'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-[#16A696] hover:shadow-md'
                  }
                `}
              >
                {isSelected && (
                  <div className="absolute top-1 right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-[#16A696]" />
                  </div>
                )}
                <span className="text-3xl mb-1">{skill.emoji}</span>
                <span className={`text-xs font-medium text-center leading-tight ${isSelected ? 'text-white' : 'text-gray-700'}`}>
                  {skill.label}
                </span>
              </motion.button>
            );
          })}
        </div>
        
        {/* Custom Skill Input */}
        <div className="max-w-md mx-auto mt-6">
          {!showCustomInput ? (
            <button
              onClick={() => setShowCustomInput(true)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-gray-300 text-gray-600 hover:border-[#16A696] hover:text-[#16A696] transition-all"
            >
              <Plus className="w-5 h-5" />
              <span className="font-medium">Add Custom Skill</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addCustomSkill()}
                placeholder="e.g., Drone Pilot, 3D Printing"
                className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-300 focus:border-[#16A696] focus:outline-none"
                autoFocus
              />
              <button
                onClick={addCustomSkill}
                disabled={!customSkillInput.trim()}
                className="px-4 py-3 rounded-xl bg-[#16A696] text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#0E7A6F] transition-colors"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowCustomInput(false);
                  setCustomSkillInput('');
                }}
                className="px-3 py-3 rounded-xl border-2 border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          )}
          
          {/* Custom Skills Chips */}
          {customSkills.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {customSkills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#16A696] text-white text-sm font-medium"
                >
                  {skill}
                  <button
                    onClick={() => removeCustomSkill(skill)}
                    className="ml-1 hover:bg-white/20 rounded-full p-0.5 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      
      {/* Selected Count */}
      {(selectedSkills.length > 0 || customSkills.length > 0) && (
        <motion.p 
          className="text-center text-sm text-gray-600 mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {selectedSkills.length + customSkills.length} skill{(selectedSkills.length + customSkills.length) !== 1 ? 's' : ''} selected
        </motion.p>
      )}
      
      {/* Next Button */}
      <Button
        size="lg"
        fullWidth
        onClick={handleNext}
        disabled={selectedSkills.length === 0 && customSkills.length === 0}
        className="max-w-md mx-auto"
      >
        Next
      </Button>
    </div>
  );
};
