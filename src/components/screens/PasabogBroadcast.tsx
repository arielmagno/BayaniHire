/**
 * Pasabog Broadcast Component
 *
 * GPS radius job broadcast - send urgent job requests to nearby workers
 * "Pasabog" = Filipino slang for "blast/broadcast"
 */

import { type FC, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Radio,
  MapPin,
  Clock,
  DollarSign,
  Users,
  Send,
  Zap,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { cn, formatPHP } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import type { UserProfile } from '../../types/matching';

interface PasabogBroadcastProps {
  currentUser: UserProfile;
  onClose: () => void;
  onBroadcastComplete?: (broadcastId: string) => void;
}

interface BroadcastConfig {
  radius: number; // in km
  jobTitle: string;
  description: string;
  urgency: 'normal' | 'urgent' | 'emergency';
  budget: number;
  duration: string; // "2 hours", "1 day", etc.
  requiredSkill: string;
}

const URGENCY_CONFIG = {
  normal: {
    label: 'Normal',
    icon: Clock,
    color: 'bg-[#B5AFA8]',
    textColor: 'text-[#7A6E63]',
    borderColor: 'border-[#B5AFA8]',
  },
  urgent: {
    label: 'Urgent',
    icon: Zap,
    color: 'bg-[#FF5F1F]',
    textColor: 'text-[#FF5F1F]',
    borderColor: 'border-[#FF5F1F]',
  },
  emergency: {
    label: 'Emergency',
    icon: AlertCircle,
    color: 'bg-[#D93025]',
    textColor: 'text-[#D93025]',
    borderColor: 'border-[#D93025]',
  },
};

const RADIUS_OPTIONS = [
  { value: 1, label: '1 km', workers: '~5-10 workers' },
  { value: 3, label: '3 km', workers: '~15-25 workers' },
  { value: 5, label: '5 km', workers: '~30-50 workers' },
  { value: 10, label: '10 km', workers: '~80-150 workers' },
  { value: 20, label: '20 km', workers: '~200+ workers' },
];

export const PasabogBroadcast: FC<PasabogBroadcastProps> = ({
  currentUser,
  onClose,
  onBroadcastComplete,
}) => {
  const [phase, setPhase] = useState<'config' | 'broadcasting' | 'complete'>('config');
  const [config, setConfig] = useState<BroadcastConfig>({
    radius: 5,
    jobTitle: '',
    description: '',
    urgency: 'normal',
    budget: 500,
    duration: '2 hours',
    requiredSkill:
      currentUser?.skills && currentUser.skills.length > 0 ? currentUser.skills[0] : '',
  });
  const [estimatedWorkers, setEstimatedWorkers] = useState(30);
  const [responsesReceived, setResponsesReceived] = useState(0);

  const handleBroadcast = useCallback(() => {
    setPhase('broadcasting');

    // Simulate broadcasting animation
    let responses = 0;
    const interval = setInterval(() => {
      responses += Math.floor(Math.random() * 3) + 1;
      setResponsesReceived(responses);

      if (responses >= estimatedWorkers * 0.6) {
        clearInterval(interval);
        setTimeout(() => {
          setPhase('complete');
          setTimeout(() => {
            onBroadcastComplete?.('broadcast_' + Date.now());
          }, 2000);
        }, 1000);
      }
    }, 300);
  }, [estimatedWorkers, onBroadcastComplete]);

  const urgencyConfig = URGENCY_CONFIG[config.urgency];

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      className="fixed inset-0 bg-gradient-to-br from-[#0D8073] to-[#042E29] z-50 overflow-y-auto"
    >
      {/* Header */}
      <div className="sticky top-0 bg-[#042E29]/80 backdrop-blur-md border-b border-white/10 z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 border border-white/25
                       flex items-center justify-center"
            aria-label="Back"
          >
            <ArrowLeft size={18} color="white" strokeWidth={2} />
          </button>
          <div className="flex-1">
            <h1 className="font-brand font-bold text-white text-[18px] leading-tight">
              Pasabog Broadcast
            </h1>
            <p className="font-body text-white/60 text-xs mt-0.5">
              Send urgent job to nearby workers
            </p>
          </div>
          <Radio size={24} color="white" className="animate-pulse" />
        </div>
      </div>

      <div className="px-4 py-6 space-y-6 pb-24">
        {/* Configuration Phase */}
        {phase === 'config' && (
          <>
            {/* Job Title */}
            <div>
              <label className="font-body font-semibold text-white text-sm mb-2 block">
                Job Title
              </label>
              <input
                type="text"
                value={config.jobTitle}
                onChange={(e) => setConfig({ ...config, jobTitle: e.target.value })}
                placeholder="e.g., Emergency plumbing repair"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20
                           text-white placeholder-white/40 font-body
                           focus:outline-none focus:ring-2 focus:ring-[#22BFB0]"
              />
            </div>

            {/* Description */}
            <div>
              <label className="font-body font-semibold text-white text-sm mb-2 block">
                Job Description
              </label>
              <textarea
                value={config.description}
                onChange={(e) => setConfig({ ...config, description: e.target.value })}
                placeholder="Describe what needs to be done..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20
                           text-white placeholder-white/40 font-body resize-none
                           focus:outline-none focus:ring-2 focus:ring-[#22BFB0]"
              />
            </div>

            {/* Urgency Level */}
            <div>
              <label className="font-body font-semibold text-white text-sm mb-3 block">
                Urgency Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(URGENCY_CONFIG) as Array<keyof typeof URGENCY_CONFIG>).map((key) => {
                  const urg = URGENCY_CONFIG[key];
                  const Icon = urg.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => setConfig({ ...config, urgency: key })}
                      className={cn(
                        'p-3 rounded-xl border-2 transition-all',
                        config.urgency === key
                          ? `${urg.color} border-white text-white`
                          : 'bg-white/10 border-white/20 text-white/70',
                      )}
                    >
                      <Icon size={20} className="mx-auto mb-1" />
                      <p className="font-body font-semibold text-xs">{urg.label}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Broadcast Radius */}
            <div>
              <label className="font-body font-semibold text-white text-sm mb-3 block flex items-center gap-2">
                <MapPin size={16} />
                Broadcast Radius
              </label>
              <div className="space-y-2">
                {RADIUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      setConfig({ ...config, radius: option.value });
                      setEstimatedWorkers(parseInt(option.workers.match(/\d+/)?.[0] || '30'));
                    }}
                    className={cn(
                      'w-full p-4 rounded-xl border-2 transition-all text-left',
                      config.radius === option.value
                        ? 'bg-[#22BFB0]/20 border-[#22BFB0] shadow-[0_0_20px_rgba(34,191,176,0.3)]'
                        : 'bg-white/10 border-white/20',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-brand font-bold text-white text-lg">
                        {option.label}
                      </span>
                      <span className="font-body text-sm text-white/70">{option.workers}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Budget */}
            <div>
              <label className="font-body font-semibold text-white text-sm mb-2 block flex items-center gap-2">
                <DollarSign size={16} />
                Budget Range
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="100"
                  max="5000"
                  step="50"
                  value={config.budget}
                  onChange={(e) => setConfig({ ...config, budget: parseInt(e.target.value) })}
                  className="flex-1"
                />
                <span className="font-brand font-bold text-white text-lg bg-white/10 px-4 py-2 rounded-xl min-w-[100px] text-center">
                  {formatPHP(config.budget)}
                </span>
              </div>
            </div>

            {/* CTA Button */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleBroadcast}
              disabled={!config.jobTitle || !config.description}
              className={cn(
                'w-full py-4 rounded-[18px] font-brand font-bold text-white text-[17px]',
                'bg-gradient-to-r from-[#FF5F1F] to-[#E54D0D] shadow-[0_6px_20px_rgba(255,95,31,.40)]',
                'flex items-center justify-center gap-2',
                'disabled:opacity-50 disabled:cursor-not-allowed',
              )}
            >
              <Send size={20} strokeWidth={2.5} />
              Broadcast to ~{estimatedWorkers} Workers
            </motion.button>
          </>
        )}

        {/* Broadcasting Phase */}
        {phase === 'broadcasting' && (
          <div className="text-center py-12">
            <motion.div
              animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-24 h-24 mx-auto mb-6 rounded-full bg-[#22BFB0]/20 
                         flex items-center justify-center border-4 border-[#22BFB0]"
            >
              <Radio size={40} color="#22BFB0" />
            </motion.div>

            <h2 className="font-brand font-bold text-white text-2xl mb-2">Broadcasting...</h2>
            <p className="font-body text-white/70 text-sm mb-6">
              Sending to workers within {config.radius}km
            </p>

            <div className="bg-white/10 rounded-2xl p-6 backdrop-blur-sm border border-white/20">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Users size={24} color="white" />
                <span className="font-brand font-bold text-white text-4xl">
                  {responsesReceived}
                </span>
              </div>
              <p className="font-body text-white/80 text-sm">Workers notified and responding</p>
            </div>
          </div>
        )}

        {/* Complete Phase */}
        {phase === 'complete' && (
          <div className="text-center py-12">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="w-24 h-24 mx-auto mb-6 rounded-full bg-[#16A057] 
                         flex items-center justify-center"
            >
              <CheckCircle2 size={48} color="white" strokeWidth={2} />
            </motion.div>

            <h2 className="font-brand font-bold text-white text-2xl mb-2">Broadcast Sent!</h2>
            <p className="font-body text-white/70 text-sm mb-6">
              {responsesReceived} workers have been notified
            </p>

            <div className="bg-white/10 rounded-2xl p-6 backdrop-blur-sm border border-white/20">
              <p className="font-body text-white text-sm leading-relaxed">
                You'll receive responses in your Matches tab. Workers will contact you directly if
                they're interested in the job.
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
