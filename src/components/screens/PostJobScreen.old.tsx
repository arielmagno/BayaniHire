import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  X,
  MapPin,
  Calendar,
  Briefcase,
  DollarSign,
  Clock,
  Award,
  AlertCircle,
} from 'lucide-react';
import { Button, Badge } from '../ui';

interface PostJobScreenProps {
  onBack: () => void;
  onSubmit: (jobData: JobFormData) => void;
}

export interface JobFormData {
  title: string;
  description: string;
  skillsRequired: string[];
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
  };
  budgetMin: number;
  budgetMax: number;
  budgetType: 'hourly' | 'fixed' | 'daily';
  startDate?: string;
  duration?: string;
  yearsOfExperienceRequired?: number;
  certificationsRequired?: string[];
  otherRequirements?: string;
}

const COMMON_SKILLS = [
  'Carpentry',
  'Plumbing',
  'Electrical',
  'Painting',
  'Construction',
  'Welding',
  'Masonry',
  'Landscaping',
  'Cleaning',
  'Driving',
  'Cooking',
  'Childcare',
  'Tutoring',
  'IT Support',
  'Appliance Repair',
];

const COMMON_CERTIFICATIONS = [
  'TESDA NC II',
  'TESDA NC III',
  'Driver\'s License',
  'Food Safety Certificate',
  'First Aid Certified',
  'Electrical License',
  'Plumbing License',
];

export const PostJobScreen: React.FC<PostJobScreenProps> = ({ onBack, onSubmit }) => {
  const [formData, setFormData] = useState<JobFormData>({
    title: '',
    description: '',
    skillsRequired: [],
    location: {
      lat: 10.3157,
      lng: 123.8854,
      address: '',
      city: 'Cebu City',
    },
    budgetMin: 0,
    budgetMax: 0,
    budgetType: 'fixed',
    startDate: '',
    duration: '',
    yearsOfExperienceRequired: undefined,
    certificationsRequired: [],
    otherRequirements: '',
  });

  const [skillInput, setSkillInput] = useState('');
  const [certInput, setCertInput] = useState('');
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const [showCertSuggestions, setShowCertSuggestions] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) newErrors.title = 'Job title is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (formData.skillsRequired.length === 0) newErrors.skills = 'At least one skill is required';
    if (!formData.location.address.trim()) newErrors.location = 'Location is required';
    if (!formData.budgetMin || formData.budgetMin <= 0) newErrors.budgetMin = 'Minimum budget is required';
    if (!formData.budgetMax || formData.budgetMax <= 0) newErrors.budgetMax = 'Maximum budget is required';
    if (formData.budgetMax < formData.budgetMin) newErrors.budgetMax = 'Max must be greater than min';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  const addSkill = (skill: string) => {
    if (skill && !formData.skillsRequired.includes(skill)) {
      setFormData({
        ...formData,
        skillsRequired: [...formData.skillsRequired, skill],
      });
      setSkillInput('');
      setShowSkillSuggestions(false);
    }
  };

  const removeSkill = (skill: string) => {
    setFormData({
      ...formData,
      skillsRequired: formData.skillsRequired.filter((s) => s !== skill),
    });
  };

  const addCertification = (cert: string) => {
    if (cert && !formData.certificationsRequired?.includes(cert)) {
      setFormData({
        ...formData,
        certificationsRequired: [...(formData.certificationsRequired || []), cert],
      });
      setCertInput('');
      setShowCertSuggestions(false);
    }
  };

  const removeCertification = (cert: string) => {
    setFormData({
      ...formData,
      certificationsRequired: formData.certificationsRequired?.filter((c) => c !== cert),
    });
  };

  const filteredSkills = COMMON_SKILLS.filter(
    (skill) =>
      skill.toLowerCase().includes(skillInput.toLowerCase()) &&
      !formData.skillsRequired.includes(skill)
  );

  const filteredCerts = COMMON_CERTIFICATIONS.filter(
    (cert) =>
      cert.toLowerCase().includes(certInput.toLowerCase()) &&
      !formData.certificationsRequired?.includes(cert)
  );

  return (
    <div className="min-h-screen bg-bg pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-wh border-b border-i4">
        <div className="px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-i5 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-i1" />
            </button>
            <h1 className="text-xl font-brand font-bold text-i0">Post a Job</h1>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="px-5 py-4 space-y-4">
        {/* Job Title */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Job Title <span className="text-neg">*</span>
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., House Painter Needed"
            className={`w-full px-4 py-3 bg-wh border rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 ${
              errors.title ? 'border-neg' : 'border-i4'
            }`}
          />
          {errors.title && <p className="text-sm text-neg mt-1">{errors.title}</p>}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Description <span className="text-neg">*</span>
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe the job, what needs to be done, and any specific requirements..."
            rows={4}
            className={`w-full px-4 py-3 bg-wh border rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 resize-none ${
              errors.description ? 'border-neg' : 'border-i4'
            }`}
          />
          {errors.description && <p className="text-sm text-neg mt-1">{errors.description}</p>}
        </div>

        {/* Skills Required */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Skills Required <span className="text-neg">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => {
                setSkillInput(e.target.value);
                setShowSkillSuggestions(true);
              }}
              onFocus={() => setShowSkillSuggestions(true)}
              placeholder="Type a skill or select from suggestions"
              className={`w-full px-4 py-3 bg-wh border rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 ${
                errors.skills ? 'border-neg' : 'border-i4'
              }`}
            />
            {showSkillSuggestions && filteredSkills.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-wh border border-i4 rounded-xl shadow-lg max-h-40 overflow-y-auto z-20">
                {filteredSkills.map((skill) => (
                  <button
                    key={skill}
                    onClick={() => addSkill(skill)}
                    className="w-full px-4 py-2 text-left hover:bg-i5 transition-colors text-i0"
                  >
                    {skill}
                  </button>
                ))}
              </div>
            )}
          </div>
          {errors.skills && <p className="text-sm text-neg mt-1">{errors.skills}</p>}
          
          {formData.skillsRequired.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {formData.skillsRequired.map((skill) => (
                <Badge key={skill} variant="secondary" size="md">
                  {skill}
                  <button
                    onClick={() => removeSkill(skill)}
                    className="ml-1 hover:bg-i4 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Location */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Location <span className="text-neg">*</span>
          </label>
          <div className="relative">
            <MapPin className="absolute left-3 top-3.5 w-5 h-5 text-i3" />
            <input
              type="text"
              value={formData.location.address}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  location: { ...formData.location, address: e.target.value },
                })
              }
              placeholder="Enter job location address"
              className={`w-full pl-11 pr-4 py-3 bg-wh border rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 ${
                errors.location ? 'border-neg' : 'border-i4'
              }`}
            />
          </div>
          {errors.location && <p className="text-sm text-neg mt-1">{errors.location}</p>}
        </div>

        {/* Budget */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Budget <span className="text-neg">*</span>
          </label>
          
          {/* Budget Type */}
          <div className="flex gap-2 mb-3">
            {[
              { label: 'Fixed', value: 'fixed' as const },
              { label: 'Hourly', value: 'hourly' as const },
              { label: 'Daily', value: 'daily' as const },
            ].map((type) => (
              <button
                key={type.value}
                onClick={() => setFormData({ ...formData, budgetType: type.value })}
                className={`flex-1 px-4 py-2 rounded-xl font-medium transition-colors ${
                  formData.budgetType === type.value
                    ? 'bg-d60 text-wh'
                    : 'bg-i5 text-i2 hover:bg-i4'
                }`}
              >
                {type.label}
              </button>
            ))}
          </div>

          {/* Min/Max */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-i2 mb-1">Minimum</label>
              <div className="relative">
                <span className="absolute left-3 top-3 text-i2">₱</span>
                <input
                  type="number"
                  value={formData.budgetMin || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, budgetMin: parseInt(e.target.value) || 0 })
                  }
                  placeholder="0"
                  className={`w-full pl-7 pr-4 py-3 bg-wh border rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 ${
                    errors.budgetMin ? 'border-neg' : 'border-i4'
                  }`}
                />
              </div>
              {errors.budgetMin && <p className="text-xs text-neg mt-1">{errors.budgetMin}</p>}
            </div>
            <div>
              <label className="block text-xs text-i2 mb-1">Maximum</label>
              <div className="relative">
                <span className="absolute left-3 top-3 text-i2">₱</span>
                <input
                  type="number"
                  value={formData.budgetMax || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, budgetMax: parseInt(e.target.value) || 0 })
                  }
                  placeholder="0"
                  className={`w-full pl-7 pr-4 py-3 bg-wh border rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 ${
                    errors.budgetMax ? 'border-neg' : 'border-i4'
                  }`}
                />
              </div>
              {errors.budgetMax && <p className="text-xs text-neg mt-1">{errors.budgetMax}</p>}
            </div>
          </div>
        </div>

        {/* Start Date (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">Start Date (Optional)</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-3.5 w-5 h-5 text-i3" />
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="w-full pl-11 pr-4 py-3 bg-wh border border-i4 rounded-xl focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </div>
        </div>

        {/* Duration (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">Duration (Optional)</label>
          <div className="relative">
            <Clock className="absolute left-3 top-3.5 w-5 h-5 text-i3" />
            <input
              type="text"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
              placeholder="e.g., 2 days, 1 week, ongoing"
              className="w-full pl-11 pr-4 py-3 bg-wh border border-i4 rounded-xl focus:outline-none focus:ring-2 focus:ring-d60"
            />
          </div>
        </div>

        {/* Years of Experience (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Years of Experience (Optional)
          </label>
          <input
            type="number"
            value={formData.yearsOfExperienceRequired || ''}
            onChange={(e) =>
              setFormData({
                ...formData,
                yearsOfExperienceRequired: parseInt(e.target.value) || undefined,
              })
            }
            placeholder="Minimum years required"
            min="0"
            className="w-full px-4 py-3 bg-wh border border-i4 rounded-xl focus:outline-none focus:ring-2 focus:ring-d60"
          />
        </div>

        {/* Certifications (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Certifications Required (Optional)
          </label>
          <div className="relative">
            <input
              type="text"
              value={certInput}
              onChange={(e) => {
                setCertInput(e.target.value);
                setShowCertSuggestions(true);
              }}
              onFocus={() => setShowCertSuggestions(true)}
              placeholder="Type a certification or select from suggestions"
              className="w-full px-4 py-3 bg-wh border border-i4 rounded-xl focus:outline-none focus:ring-2 focus:ring-d60"
            />
            {showCertSuggestions && filteredCerts.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-wh border border-i4 rounded-xl shadow-lg max-h-40 overflow-y-auto z-20">
                {filteredCerts.map((cert) => (
                  <button
                    key={cert}
                    onClick={() => addCertification(cert)}
                    className="w-full px-4 py-2 text-left hover:bg-i5 transition-colors text-i0"
                  >
                    {cert}
                  </button>
                ))}
              </div>
            )}
          </div>

          {formData.certificationsRequired && formData.certificationsRequired.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {formData.certificationsRequired.map((cert) => (
                <Badge key={cert} variant="secondary" size="md">
                  <Award className="w-3 h-3 mr-1" />
                  {cert}
                  <button
                    onClick={() => removeCertification(cert)}
                    className="ml-1 hover:bg-i4 rounded-full p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Other Requirements (Optional) */}
        <div>
          <label className="block text-sm font-semibold text-i0 mb-2">
            Other Requirements (Optional)
          </label>
          <textarea
            value={formData.otherRequirements}
            onChange={(e) => setFormData({ ...formData, otherRequirements: e.target.value })}
            placeholder="Any other specific requirements or preferences..."
            rows={3}
            className="w-full px-4 py-3 bg-wh border border-i4 rounded-xl focus:outline-none focus:ring-2 focus:ring-d60 resize-none"
          />
        </div>

        {/* Info Box */}
        <div className="bg-d5 border border-d30 rounded-xl p-4">
          <div className="flex gap-3">
            <AlertCircle className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-i1">
              Your job posting will be visible to freelancers in your area. You'll receive applications and can invite specific freelancers to apply.
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <Button
          onClick={handleSubmit}
          className="w-full bg-d60 hover:bg-d70 text-wh py-4 text-lg font-semibold"
        >
          Post Job
        </Button>
      </div>
    </div>
  );
};

export default PostJobScreen;
