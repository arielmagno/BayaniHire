import { type FC, useState, useCallback, useEffect } from 'react';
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
  Activity,
  ChevronDown,
  Wrench,
  Loader,
} from 'lucide-react';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { LocationMapPreview } from '../ui/LocationMapPreview';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';

interface PasabogBroadcastProps {
  currentUser: UserProfile;
  onClose: () => void;
  onBroadcastComplete?: (broadcastId: string) => void;
}

interface BroadcastConfig {
  radius: number; // in km
  description: string;
  urgency: 'normal' | 'urgent' | 'emergency';
  budget: number;
  duration: string;
  requiredSkills: string[];
  location: string;
  mapLat: number;
  mapLng: number;
}

const SKILL_OPTIONS = [
  'Plumbing',
  'Electrical',
  'Carpentry',
  'Cleaning',
  'Aircon Tech',
  'Appliance Repair',
  'Pest Control',
  'Masonry',
  'General Helper',
];

const URGENCY_CONFIG = {
  normal: {
    label: 'Normal',
    desc: 'Pag may time',
    icon: Clock,
    colorClass: 'text-i1',
    bgClass: 'bg-bg border-line hover:border-d30',
    activeClass: 'bg-wh border-d60 ring-1 ring-d60',
    iconColor: 'text-d60',
  },
  urgent: {
    label: 'Urgent',
    desc: 'Kailangan ngayon',
    icon: Zap,
    colorClass: 'text-a50',
    bgClass: 'bg-bg border-line hover:border-a30',
    activeClass: 'bg-a50/10 border-a50 ring-1 ring-a50',
    iconColor: 'text-a50',
  },
  emergency: {
    label: 'Emergency',
    desc: 'ASAP / Critical',
    icon: AlertCircle,
    colorClass: 'text-neg',
    bgClass: 'bg-bg border-line hover:border-neg/40',
    activeClass: 'bg-neg/10 border-neg ring-1 ring-neg',
    iconColor: 'text-neg',
  },
};

const RADIUS_OPTIONS = [
  { value: 1, label: '1 km', workers: '~5-10 workers', iconSize: 16 },
  { value: 3, label: '3 km', workers: '~15-25 workers', iconSize: 20 },
  { value: 5, label: '5 km', workers: '~30-50 workers', iconSize: 24 },
  { value: 10, label: '10 km', workers: '~80+ workers', iconSize: 28 },
];

export const PasabogBroadcast: FC<PasabogBroadcastProps> = ({
  currentUser,
  onClose,
  onBroadcastComplete,
}) => {
  const [phase, setPhase] = useState<'config' | 'broadcasting' | 'complete'>('config');
  const [config, setConfig] = useState<BroadcastConfig>({
    radius: 3,
    description: '',
    urgency: 'urgent',
    budget: 500,
    duration: '2 hours',
    requiredSkills: [],
    location: currentUser?.location?.city || '',
    mapLat: currentUser?.location?.lat ?? 10.3157,
    mapLng: currentUser?.location?.lng ?? 123.8854,
  });
  const [skillInput, setSkillInput] = useState('');
  const [estimatedWorkers, setEstimatedWorkers] = useState(20);
  const [responsesReceived, setResponsesReceived] = useState(0);

  const [locationSuggestions, setLocationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [locationSuggestBusy, setLocationSuggestBusy] = useState(false);
  const [locationFieldFocused, setLocationFieldFocused] = useState(false);
  const [reverseGeocodeBusy, setReverseGeocodeBusy] = useState(false);

  useEffect(() => {
    const q = config.location.trim();
    if (!locationFieldFocused || q.length < 2) {
      setLocationSuggestions([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setLocationSuggestBusy(true);
      try {
        const rows = await searchPhilippinePlaces(q);
        setLocationSuggestions(rows);
      } catch {
        setLocationSuggestions([]);
      } finally {
        setLocationSuggestBusy(false);
      }
    }, 320);
    return () => window.clearTimeout(id);
  }, [config.location, locationFieldFocused]);

  const applyPlaceSuggestion = (s: PlaceSuggestion) => {
    setConfig((prev) => ({
      ...prev,
      location: s.label,
      mapLat: s.lat,
      mapLng: s.lng,
    }));
    setLocationSuggestions([]);
    setLocationFieldFocused(false);
  };

  const handleMapPositionChange = async (lat: number, lng: number) => {
    setConfig((prev) => ({ ...prev, mapLat: lat, mapLng: lng }));
    setLocationSuggestions([]);
    setReverseGeocodeBusy(true);
    try {
      const label = await reverseGeocodePhilippines(lat, lng);
      if (label) {
        setConfig((prev) => ({ ...prev, mapLat: lat, mapLng: lng, location: label }));
      }
    } catch {
    } finally {
      setReverseGeocodeBusy(false);
    }
  };

  const handleBroadcast = useCallback(() => {
    setPhase('broadcasting');

    let responses = 0;
    const interval = setInterval(() => {
      responses += Math.floor(Math.random() * 2) + 1;
      setResponsesReceived(responses);

      if (responses >= estimatedWorkers * 0.4) {
        clearInterval(interval);
        setTimeout(() => {
          setPhase('complete');
          setTimeout(() => {
            onBroadcastComplete?.('broadcast_' + Date.now());
          }, 3500);
        }, 1000);
      }
    }, 450);
  }, [estimatedWorkers, onBroadcastComplete]);

  // Dynamic header color based on urgency
  const getHeaderColor = () => {
    if (config.urgency === 'emergency') return 'bg-neg text-wh';
    if (config.urgency === 'urgent') return 'bg-a50 text-wh';
    return 'bg-wh border-b border-line text-i0';
  };

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      className="fixed inset-0 bg-bg z-50 flex flex-col"
    >
      {/* Header */}
      <div className={cn("flex-shrink-0 flex items-center justify-between px-4 py-4 transition-colors duration-300", getHeaderColor())}>
        <button
          onClick={onClose}
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center transition-colors",
            config.urgency === 'normal' ? 'bg-bg hover:bg-d5 text-i0' : 'bg-wh/20 hover:bg-wh/30 text-wh'
          )}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-col items-center">
          <h1 className="font-brand font-bold text-lg leading-tight flex items-center gap-2">
            Pasabog Broadcast <Activity className="w-4 h-4 animate-pulse" />
          </h1>
          <p className={cn("font-body text-xs", config.urgency === 'normal' ? 'text-i2' : 'text-wh/80')}>
            Nearby SOS Alert
          </p>
        </div>
        <div className="w-10" /> {/* Spacer */}
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {phase === 'config' && (
            <motion.div 
              key="config"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-5 space-y-8 pb-32"
            >
              {/* Urgency Level */}
              <div className="space-y-3">
                <label className="font-brand font-bold text-i0 text-base flex items-center gap-2">
                  <Zap className="w-5 h-5 text-d60" />
                  Urgency Level
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {(Object.keys(URGENCY_CONFIG) as Array<keyof typeof URGENCY_CONFIG>).map((key) => {
                    const urg = URGENCY_CONFIG[key];
                    const Icon = urg.icon;
                    const isActive = config.urgency === key;
                    return (
                      <button
                        key={key}
                        onClick={() => setConfig({ ...config, urgency: key })}
                        className={cn(
                          'p-3 rounded-2xl border-2 transition-all text-center flex flex-col items-center gap-2',
                          isActive ? urg.activeClass : urg.bgClass
                        )}
                      >
                        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center bg-wh shadow-sm", urg.iconColor)}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <p className={cn("font-brand font-bold text-sm leading-tight", isActive ? urg.colorClass : 'text-i1')}>{urg.label}</p>
                          <p className="font-body text-[10px] text-i3 mt-0.5">{urg.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Job Details */}
              <div className="space-y-4 bg-wh p-5 rounded-3xl border border-line shadow-sm">
                <div>
                  <label className="font-brand font-bold text-i0 text-sm mb-2 block">Anong kailangan mo? (Pumili ng hanggang 3)</label>
                  
                  {config.requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {config.requiredSkills.map(skill => (
                        <span key={skill} className="px-3 py-1.5 bg-d60 text-white rounded-full text-sm font-body flex items-center gap-1 shadow-sm">
                          {skill}
                          <button 
                            type="button" 
                            onClick={() => setConfig({...config, requiredSkills: config.requiredSkills.filter(s => s !== skill)})}
                            className="ml-1 hover:text-white/80 transition-colors"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        const val = skillInput.replace(',', '').trim();
                        if (val && config.requiredSkills.length < 3 && !config.requiredSkills.includes(val)) {
                          setConfig({...config, requiredSkills: [...config.requiredSkills, val]});
                          setSkillInput('');
                        }
                      }
                    }}
                    placeholder={config.requiredSkills.length >= 3 ? "Maximum of 3 skills reached" : "I-type at i-press ang Enter..."}
                    disabled={config.requiredSkills.length >= 3}
                    className="w-full px-4 py-3 rounded-xl bg-bg border border-line text-i0 placeholder-i3 font-body focus:outline-none focus:border-d60 focus:ring-1 focus:ring-d60 transition-all disabled:opacity-50"
                  />
                  
                  {config.requiredSkills.length < 3 && skillInput.length === 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {SKILL_OPTIONS.filter(s => !config.requiredSkills.includes(s)).map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => setConfig({ ...config, requiredSkills: [...config.requiredSkills, skill] })}
                          className="px-3 py-1.5 bg-d5 hover:bg-d10 text-d60 border border-d30 rounded-full text-xs font-body transition-colors"
                        >
                          + {skill}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="font-brand font-bold text-i0 text-sm mb-2 block">Saan Gagawin?</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={config.location}
                      autoComplete="off"
                      onChange={(e) => setConfig({ ...config, location: e.target.value })}
                      onFocus={() => setLocationFieldFocused(true)}
                      onBlur={() => window.setTimeout(() => setLocationFieldFocused(false), 200)}
                      placeholder="Hal. Barangay Lahug, Cebu City"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-bg border border-line text-i0 placeholder-i3 font-body focus:outline-none focus:border-d60 focus:ring-1 focus:ring-d60 transition-all"
                    />
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-i2 w-4 h-4 pointer-events-none" />
                    
                    {/* Location Autocomplete Suggestions */}
                    {(locationSuggestBusy || locationSuggestions.length > 0) && locationFieldFocused && (
                      <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-auto rounded-xl border border-line bg-white shadow-xl">
                        {locationSuggestBusy ? (
                          <div className="flex items-center gap-2 px-3 py-3 font-body text-sm text-i2">
                            <Loader className="h-4 w-4 animate-spin text-d60" />
                            Hinahanap...
                          </div>
                        ) : (
                          <ul className="py-1">
                            {locationSuggestions.map((s) => (
                              <li key={`${s.lat},${s.lng}-${s.label}`}>
                                <button
                                  type="button"
                                  className="w-full px-4 py-2.5 text-left font-body text-sm text-i0 hover:bg-d5 transition-colors"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => applyPlaceSuggestion(s)}
                                >
                                  {s.label}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Map Preview */}
                  <div className="mt-3 relative rounded-xl overflow-hidden border border-line">
                    {reverseGeocodeBusy && (
                      <div className="absolute top-2 left-2 z-10 bg-wh/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm flex items-center gap-2 font-body text-xs text-i0 border border-line">
                        <Loader className="h-3 w-3 animate-spin text-d60" />
                        Kinukuha ang address...
                      </div>
                    )}
                    <LocationMapPreview
                      lat={config.mapLat}
                      lng={config.mapLng}
                      height={140}
                      onPositionChange={(lat, lng) => void handleMapPositionChange(lat, lng)}
                    />
                  </div>
                </div>
                <div>
                  <label className="font-brand font-bold text-i0 text-sm mb-2 block">Detalye (Optional)</label>
                  <textarea
                    value={config.description}
                    onChange={(e) => setConfig({ ...config, description: e.target.value })}
                    placeholder="Sabihin ang sitwasyon para handa ang pupunta..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl bg-bg border border-line text-i0 placeholder-i3 font-body resize-none focus:outline-none focus:border-d60 focus:ring-1 focus:ring-d60 transition-all"
                  />
                </div>
              </div>

              {/* Radius */}
              <div className="space-y-3">
                <label className="font-brand font-bold text-i0 text-base flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-d60" />
                  Lawak ng Broadcast (Radius)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {RADIUS_OPTIONS.map((option) => {
                    const isActive = config.radius === option.value;
                    return (
                      <button
                        key={option.value}
                        onClick={() => {
                          setConfig({ ...config, radius: option.value });
                          setEstimatedWorkers(parseInt(option.workers.match(/\d+/)?.[0] || '30'));
                        }}
                        className={cn(
                          'p-4 rounded-2xl border-2 transition-all flex items-center justify-between',
                          isActive
                            ? 'bg-d60/5 border-d60 ring-1 ring-d60'
                            : 'bg-wh border-line hover:border-d30'
                        )}
                      >
                        <div className="flex flex-col items-start">
                          <span className={cn("font-brand font-bold text-lg", isActive ? 'text-d60' : 'text-i0')}>
                            {option.label}
                          </span>
                          <span className="font-body text-xs text-i2">{option.workers}</span>
                        </div>
                        <Radio size={option.iconSize} className={isActive ? 'text-d60' : 'text-i3'} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Budget */}
              <div className="space-y-3 bg-wh p-5 rounded-3xl border border-line shadow-sm">
                <label className="font-brand font-bold text-i0 text-sm flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-d60" />
                  Budget Limit
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="100"
                    max="5000"
                    step="50"
                    value={config.budget}
                    onChange={(e) => setConfig({ ...config, budget: parseInt(e.target.value) })}
                    className="flex-1 accent-d60"
                  />
                  <div className="font-brand font-extrabold text-i0 text-xl bg-bg px-4 py-2 rounded-xl min-w-[120px] text-center border border-line">
                    {formatPHP(config.budget)}
                  </div>
                </div>
                <p className="font-body text-[11px] text-i2 text-center mt-2">
                  Mas mataas na budget, mas mabilis ang response rate.
                </p>
              </div>
            </motion.div>
          )}

          {phase === 'broadcasting' && (
            <motion.div 
              key="broadcasting"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full min-h-[60vh] px-6"
            >
              {/* Radar Animation */}
              <div className="relative w-48 h-48 mb-8 flex items-center justify-center">
                <motion.div
                  animate={{ scale: [1, 2.5], opacity: [0.8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                  className={cn("absolute inset-0 rounded-full", 
                    config.urgency === 'emergency' ? 'bg-neg' : 
                    config.urgency === 'urgent' ? 'bg-a50' : 'bg-d60'
                  )}
                />
                <motion.div
                  animate={{ scale: [1, 1.8], opacity: [0.8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                  className={cn("absolute inset-0 rounded-full", 
                    config.urgency === 'emergency' ? 'bg-neg' : 
                    config.urgency === 'urgent' ? 'bg-a50' : 'bg-d60'
                  )}
                />
                <div className={cn("relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-2xl",
                   config.urgency === 'emergency' ? 'bg-neg text-wh' : 
                   config.urgency === 'urgent' ? 'bg-a50 text-wh' : 'bg-d60 text-wh'
                )}>
                  <Radio size={36} className="animate-pulse" />
                </div>
              </div>

              <h2 className="font-brand font-extrabold text-i0 text-3xl mb-3 text-center">Naghahanap...</h2>
              <p className="font-body text-i1 text-base text-center max-w-[280px] mb-8">
                Pinapadala ang alert sa mga workers sa loob ng {config.radius}km radius.
              </p>

              <div className="bg-wh rounded-2xl p-6 w-full shadow-lg border border-line flex flex-col items-center">
                <div className="flex items-center gap-3 mb-2">
                  <Users size={28} className="text-d60" />
                  <span className="font-brand font-bold text-i0 text-4xl">
                    {responsesReceived}
                  </span>
                </div>
                <p className="font-body text-i2 text-sm font-semibold uppercase tracking-wider">
                  Workers Notified
                </p>
              </div>
            </motion.div>
          )}

          {phase === 'complete' && (
            <motion.div 
              key="complete"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center h-full min-h-[60vh] px-6 text-center"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="w-28 h-28 mx-auto mb-6 rounded-full bg-pos/15 flex items-center justify-center border-4 border-pos"
              >
                <CheckCircle2 size={56} className="text-pos" strokeWidth={2.5} />
              </motion.div>

              <h2 className="font-brand font-extrabold text-i0 text-3xl mb-3">Signal Sent!</h2>
              <p className="font-body text-i1 text-base mb-8 max-w-[280px]">
                Matagumpay na naipadala ang alert sa <strong className="text-i0">{responsesReceived} workers</strong> sa inyong lugar.
              </p>

              <div className="bg-bg rounded-2xl p-5 border border-line w-full">
                <div className="flex items-start gap-3 text-left">
                  <Activity className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
                  <p className="font-body text-sm text-i1 leading-relaxed">
                    Hintayin ang response nila sa iyong <strong className="text-i0">Matches tab</strong>. Makakapag-chat sila sayo nang direkta kapag tinanggap nila ang job.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fixed Bottom CTA for Config Phase */}
      <AnimatePresence>
        {phase === 'config' && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="p-5 bg-wh border-t border-line"
          >
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleBroadcast}
              disabled={config.requiredSkills.length === 0 || !config.location}
              className={cn(
                'w-full py-4 rounded-2xl font-brand font-bold text-wh text-lg shadow-lg flex items-center justify-center gap-2 transition-all',
                (config.requiredSkills.length === 0 || !config.location) ? 'bg-line text-i2 shadow-none cursor-not-allowed' :
                config.urgency === 'emergency' ? 'bg-neg hover:bg-neg/90 shadow-neg/30' :
                config.urgency === 'urgent' ? 'bg-a50 hover:bg-a60 shadow-a50/30' :
                'bg-d60 hover:bg-d70 shadow-d60/30'
              )}
            >
              <Send size={20} strokeWidth={2.5} />
              I-Broadcast na
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
