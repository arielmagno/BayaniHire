import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Wrench, Zap, Hammer, Droplet, Paintbrush, Shield } from 'lucide-react';
import { Badge } from '../ui';

interface SkillsSectionProps {
  skills: string[];
  isEditable?: boolean;
  onAddSkill?: (skill: string) => void;
  onRemoveSkill?: (skill: string) => void;
}

// Skill categories with icons for better organization
const SKILL_CATEGORIES = {
  construction: {
    icon: Hammer,
    color: 'bg-orange-100 text-orange-700',
    borderColor: 'border-orange-300',
    label: 'Construction',
    skills: ['Carpentry', 'Masonry', 'Welding', 'Concrete Work', 'Painting'],
  },
  electrical: {
    icon: Zap,
    color: 'bg-yellow-100 text-yellow-700',
    borderColor: 'border-yellow-300',
    label: 'Electrical',
    skills: ['Electrician', 'Wiring', 'CCTV Installation', 'Solar Panel'],
  },
  plumbing: {
    icon: Droplet,
    color: 'bg-blue-100 text-blue-700',
    borderColor: 'border-blue-300',
    label: 'Plumbing',
    skills: ['Plumbing', 'Pipe Repair', 'Water System', 'Drainage'],
  },
  finishing: {
    icon: Paintbrush,
    color: 'bg-purple-100 text-purple-700',
    borderColor: 'border-purple-300',
    label: 'Finishing',
    skills: ['Painting', 'Tiling', 'Ceiling Work', 'Flooring'],
  },
  maintenance: {
    icon: Wrench,
    color: 'bg-green-100 text-green-700',
    borderColor: 'border-green-300',
    label: 'Maintenance',
    skills: ['General Repair', 'A/C Repair', 'Appliance Repair', 'Cleaning'],
  },
  safety: {
    icon: Shield,
    color: 'bg-red-100 text-red-700',
    borderColor: 'border-red-300',
    label: 'Safety & Certifications',
    skills: ['Safety Officer', 'First Aid', 'TESDA Certified', 'Licensed'],
  },
};

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills,
  isEditable = false,
  onAddSkill,
  onRemoveSkill,
}) => {
  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkill, setNewSkill] = useState('');

  // Group skills by category
  const groupedSkills = Object.entries(SKILL_CATEGORIES).map(([key, category]) => ({
    key,
    ...category,
    userSkills: skills.filter(skill => 
      category.skills.some(catSkill => 
        skill.toLowerCase().includes(catSkill.toLowerCase()) ||
        catSkill.toLowerCase().includes(skill.toLowerCase())
      )
    ),
  }));

  // Ungrouped/other skills
  const allCategorizedSkills = Object.values(SKILL_CATEGORIES).flatMap(cat => cat.skills);
  const otherSkills = skills.filter(skill => 
    !allCategorizedSkills.some(catSkill => 
      skill.toLowerCase().includes(catSkill.toLowerCase()) ||
      catSkill.toLowerCase().includes(skill.toLowerCase())
    )
  );

  const handleAddSkill = () => {
    if (newSkill.trim() && onAddSkill) {
      onAddSkill(newSkill.trim());
      setNewSkill('');
      setShowAddSkill(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Categorized Skills */}
      {groupedSkills
        .filter(category => category.userSkills.length > 0)
        .map((category) => {
          const Icon = category.icon;
          return (
            <motion.div
              key={category.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-2xl p-4 border-2 ${category.borderColor} shadow-sm`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl ${category.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{category.label}</h3>
                  <p className="text-xs text-gray-500">{category.userSkills.length} skill{category.userSkills.length !== 1 ? 's' : ''}</p>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-2">
                {category.userSkills.map((skill) => (
                  <motion.div
                    key={skill}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="group relative"
                  >
                    <div className={`px-3 py-1.5 rounded-full font-medium text-sm ${category.color} flex items-center gap-2`}>
                      {skill}
                      {isEditable && onRemoveSkill && (
                        <button
                          onClick={() => onRemoveSkill(skill)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          );
        })}

      {/* Other Skills (Uncategorized) */}
      {otherSkills.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-4 border-2 border-gray-200 shadow-sm"
        >
          <h3 className="font-semibold text-gray-900 mb-3">Other Skills</h3>
          <div className="flex flex-wrap gap-2">
            {otherSkills.map((skill) => (
              <motion.div
                key={skill}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="group relative"
              >
                <div className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full font-medium text-sm flex items-center gap-2">
                  {skill}
                  {isEditable && onRemoveSkill && (
                    <button
                      onClick={() => onRemoveSkill(skill)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Add Skill Button */}
      {isEditable && onAddSkill && (
        <AnimatePresence>
          {!showAddSkill ? (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddSkill(true)}
              className="w-full py-3 border-2 border-dashed border-gray-300 rounded-2xl text-gray-600 hover:border-[#16A696] hover:text-[#16A696] hover:bg-[#16A696]/5 transition-colors flex items-center justify-center gap-2 font-medium"
            >
              <Plus className="w-5 h-5" />
              Add New Skill
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-2xl p-4 border-2 border-[#16A696] shadow-md"
            >
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                placeholder="e.g., Welding, Tiling, etc."
                className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#16A696] focus:border-transparent mb-3"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddSkill}
                  className="flex-1 py-2 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-xl font-medium transition-colors"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setShowAddSkill(false);
                    setNewSkill('');
                  }}
                  className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Empty State */}
      {skills.length === 0 && !showAddSkill && (
        <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-300">
          <Wrench className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">No skills added yet</p>
          {isEditable && onAddSkill && (
            <button
              onClick={() => setShowAddSkill(true)}
              className="px-6 py-2 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-xl font-medium transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add Your First Skill
            </button>
          )}
        </div>
      )}
    </div>
  );
};
