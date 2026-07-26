import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Wrench, Zap, Hammer, Droplet, Paintbrush, Shield } from 'lucide-react';
import React, { useState } from 'react';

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
    color: 'bg-d5 text-d70',
    borderColor: 'border-d10',
    label: 'Construction',
    skills: ['Carpentry', 'Masonry', 'Welding', 'Concrete Work', 'Painting'],
  },
  electrical: {
    icon: Zap,
    color: 'bg-d10 text-d80',
    borderColor: 'border-d30',
    label: 'Electrical',
    skills: ['Electrician', 'Wiring', 'CCTV Installation', 'Solar Panel'],
  },
  plumbing: {
    icon: Droplet,
    color: 'bg-d5 text-d70',
    borderColor: 'border-d30',
    label: 'Plumbing',
    skills: ['Plumbing', 'Pipe Repair', 'Water System', 'Drainage'],
  },
  finishing: {
    icon: Paintbrush,
    color: 'bg-d5 text-d70',
    borderColor: 'border-d30',
    label: 'Finishing',
    skills: ['Painting', 'Tiling', 'Ceiling Work', 'Flooring'],
  },
  maintenance: {
    icon: Wrench,
    color: 'bg-d5 text-d70',
    borderColor: 'border-d10',
    label: 'Maintenance',
    skills: ['General Repair', 'A/C Repair', 'Appliance Repair', 'Cleaning'],
  },
  safety: {
    icon: Shield,
    color: 'bg-d10 text-d80',
    borderColor: 'border-d30',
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
    <div data-presence="operational" className="space-y-4 font-body">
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
              className={`rounded-[28px] border bg-wh p-4 ${category.borderColor} shadow-sm`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl ${category.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-brand font-semibold text-i0">{category.label}</h3>
                  <p className="font-body text-xs text-i2">{category.userSkills.length} skill{category.userSkills.length !== 1 ? 's' : ''}</p>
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
                          aria-label={`Remove ${skill}`}
                          className="flex h-11 w-11 items-center justify-center rounded-full text-current transition-colors hover:bg-wh/60"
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
          className="rounded-[28px] border border-line bg-wh p-4 shadow-sm"
        >
          <h3 className="mb-3 font-brand font-semibold text-i0">Other Skills</h3>
          <div className="flex flex-wrap gap-2">
            {otherSkills.map((skill) => (
              <motion.div
                key={skill}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="group relative"
              >
                <div className="flex min-h-11 items-center gap-2 rounded-full bg-d5 px-3 py-1.5 font-body text-sm font-medium text-d70">
                  {skill}
                  {isEditable && onRemoveSkill && (
                    <button
                      onClick={() => onRemoveSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-current transition-colors hover:bg-wh/60"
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
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-d30 py-3 font-body font-semibold text-d70 transition-colors hover:border-d60 hover:bg-d5"
            >
              <Plus className="w-5 h-5" />
              Add New Skill
            </motion.button>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="rounded-[28px] border-2 border-d60 bg-wh p-4 premium-shadow"
            >
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                placeholder="e.g., Welding, Tiling, etc."
                className="mb-3 min-h-14 w-full rounded-xl border-2 border-line bg-wh px-4 py-2 font-body text-base text-i0 focus:border-d60 focus:ring-2 focus:ring-d60/30"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddSkill}
                  className="min-h-12 flex-1 rounded-xl border-2 border-a50 bg-a50 py-2 font-body font-semibold text-wh transition-colors hover:border-a60 hover:bg-a60"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setShowAddSkill(false);
                    setNewSkill('');
                  }}
                  className="min-h-12 flex-1 rounded-xl border-2 border-d10 bg-d5 py-2 font-body font-semibold text-d70 transition-colors hover:bg-d10"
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
        <div className="rounded-[28px] border-2 border-dashed border-d30 bg-wh py-12 text-center">
          <Wrench className="mx-auto mb-4 h-16 w-16 text-d30" />
          <p className="mb-4 font-body text-i2">No skills added yet</p>
          {isEditable && onAddSkill && (
            <button
              onClick={() => setShowAddSkill(true)}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border-2 border-a50 bg-a50 px-6 py-2 font-body font-semibold text-wh transition-colors hover:border-a60 hover:bg-a60"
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
