/**
 * BookingScreen (Grab-style)
 * Book a worker with date/time selection
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock, MapPin, FileText, CheckCircle2 } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { GrabBtn, GrabTopBar } from '../ui/GrabUI';
import { formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';

interface BookingScreenProps {
  worker: UserProfile;
  onBack: () => void;
  onConfirmBooking: (booking: BookingDetails) => void;
}

export interface BookingDetails {
  workerId: string;
  date: Date;
  timeSlot: string;
  duration: number; // hours
  description: string;
  location: string;
}

export const BookingScreen: React.FC<BookingScreenProps> = ({
  worker,
  onBack,
  onConfirmBooking,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [duration, setDuration] = useState(4); // Default 4 hours
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');

  // Generate next 14 days
  const dates = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    return date;
  });

  const timeSlots = [
    '8:00 AM',
    '9:00 AM',
    '10:00 AM',
    '11:00 AM',
    '1:00 PM',
    '2:00 PM',
    '3:00 PM',
    '4:00 PM',
  ];

  const handleConfirm = () => {
    if (selectedDate && selectedTime && description && location) {
      onConfirmBooking({
        workerId: worker.id,
        date: selectedDate,
        timeSlot: selectedTime,
        duration,
        description,
        location,
      });
    }
  };

  const totalCost = (worker.hourlyRate || 0) * duration;
  const canProceed =
    step === 1 ? selectedDate && selectedTime : step === 2 ? description && location : true;

  return (
    <div className="absolute inset-0 bg-[#F5F2EE] flex flex-col overflow-hidden animate-slide-in-right">
      {/* Header */}
      <GrabTopBar onBack={onBack} title="Book Worker" sub={`Step ${step} of 3`} />

      {/* Worker card */}
      <div className="mx-4 mt-3.5 mb-4 bg-white border border-[#E2DDD8] rounded-[18px] p-3.5 flex items-center gap-3">
        <Avatar
          src={worker.photoURL}
          name={worker.name}
          size={48}
          fallbackColor={worker.accentColor}
        />
        <div className="flex-1 min-w-0">
          <div className="font-brand font-bold text-[15px] text-[#1A1209] truncate">
            {worker.name}
          </div>
          <div className="font-body text-[12.5px] text-[#12A898]">
            {worker.skill || worker.skills[0]}
          </div>
        </div>
        <div className="text-right">
          <div className="font-brand font-bold text-[17px] text-[#1A1209]">
            {formatPHP(worker.hourlyRate || 0)}
          </div>
          <div className="font-body text-[11px] text-[#7A6E63]">/hour</div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-28">
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Date selection */}
            <div className="mb-5">
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2.5 flex items-center gap-1.5">
                <Calendar size={13} strokeWidth={2} />
                SELECT DATE
              </div>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {dates.map((date) => {
                  const isSelected = selectedDate?.toDateString() === date.toDateString();
                  const dayName = date.toLocaleDateString('en-US', {
                    weekday: 'short',
                  });
                  const dayNum = date.getDate();

                  return (
                    <button
                      key={date.toISOString()}
                      onClick={() => setSelectedDate(date)}
                      className={`flex-shrink-0 w-16 py-3 rounded-[14px] border-[1.5px] cursor-pointer transition-all duration-200 ${
                        isSelected ? 'bg-[#12A898] border-[#12A898]' : 'bg-white border-[#E2DDD8]'
                      }`}
                    >
                      <div
                        className={`font-body font-medium text-[11px] ${
                          isSelected ? 'text-white/75' : 'text-[#7A6E63]'
                        }`}
                      >
                        {dayName}
                      </div>
                      <div
                        className={`font-brand font-bold text-[18px] mt-0.5 ${
                          isSelected ? 'text-white' : 'text-[#1A1209]'
                        }`}
                      >
                        {dayNum}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Time selection */}
            <div className="mb-5">
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2.5 flex items-center gap-1.5">
                <Clock size={13} strokeWidth={2} />
                SELECT TIME
              </div>
              <div className="grid grid-cols-4 gap-2">
                {timeSlots.map((time) => {
                  const isSelected = selectedTime === time;
                  return (
                    <button
                      key={time}
                      onClick={() => setSelectedTime(time)}
                      className={`py-3 rounded-[12px] border-[1.5px] cursor-pointer transition-all duration-200 ${
                        isSelected ? 'bg-[#12A898] border-[#12A898]' : 'bg-white border-[#E2DDD8]'
                      }`}
                    >
                      <div
                        className={`font-body font-semibold text-[12.5px] ${
                          isSelected ? 'text-white' : 'text-[#36291A]'
                        }`}
                      >
                        {time}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration */}
            <div>
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2.5">
                DURATION (HOURS)
              </div>
              <input
                type="range"
                min={1}
                max={12}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full h-1 accent-[#12A898]"
              />
              <div className="flex justify-between items-center mt-2">
                <span className="font-body text-[13px] text-[#7A6E63]">1 hour</span>
                <span className="font-brand font-bold text-[20px] text-[#12A898]">
                  {duration} hrs
                </span>
                <span className="font-body text-[13px] text-[#7A6E63]">12 hours</span>
              </div>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Job description */}
            <div className="mb-5">
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2.5 flex items-center gap-1.5">
                <FileText size={13} strokeWidth={2} />
                JOB DESCRIPTION
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you need help with..."
                className="w-full min-h-[120px] px-4 py-3 bg-white border border-[#E2DDD8] rounded-[14px] font-body text-[14px] text-[#1A1209] resize-none outline-none focus:border-[#12A898] placeholder:text-[#B5AFA8]"
              />
            </div>

            {/* Location */}
            <div>
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2.5 flex items-center gap-1.5">
                <MapPin size={13} strokeWidth={2} />
                LOCATION
              </div>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter job location address"
                className="w-full px-4 py-3 bg-white border border-[#E2DDD8] rounded-[14px] font-body text-[14px] text-[#1A1209] outline-none focus:border-[#12A898] placeholder:text-[#B5AFA8]"
              />
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Summary */}
            <div className="bg-white border border-[#E2DDD8] rounded-[18px] p-4 mb-4">
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-3">
                BOOKING SUMMARY
              </div>
              {[
                [
                  'Date & Time',
                  `${selectedDate?.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })} at ${selectedTime}`,
                ],
                ['Duration', `${duration} hours`],
                ['Location', location],
                ['Service', worker.skill || worker.skills[0]],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between py-2 border-b border-[#E2DDD8] last:border-0"
                >
                  <span className="font-body text-[13px] text-[#7A6E63]">{label}</span>
                  <span className="font-body font-semibold text-[13px] text-[#1A1209]">
                    {value}
                  </span>
                </div>
              ))}
            </div>

            {/* Cost breakdown */}
            <div className="bg-white border border-[#E2DDD8] rounded-[18px] p-4">
              <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-3">
                COST BREAKDOWN
              </div>
              <div className="flex justify-between py-2 border-b border-[#E2DDD8]">
                <span className="font-body text-[13px] text-[#7A6E63]">Hourly Rate</span>
                <span className="font-body font-semibold text-[13px] text-[#1A1209]">
                  {formatPHP(worker.hourlyRate || 0)}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E2DDD8]">
                <span className="font-body text-[13px] text-[#7A6E63]">Hours</span>
                <span className="font-body font-semibold text-[13px] text-[#1A1209]">
                  {duration}
                </span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="font-brand font-bold text-[16px] text-[#1A1209]">Total</span>
                <span className="font-brand font-bold text-[20px] text-[#12A898]">
                  {formatPHP(totalCost)}
                </span>
              </div>
            </div>

            <div className="mt-4 bg-[#EBF9F7] border border-[#C4EDE9] rounded-[14px] p-3.5 flex items-start gap-2.5">
              <CheckCircle2
                size={18}
                strokeWidth={2}
                className="text-[#12A898] flex-shrink-0 mt-0.5"
              />
              <p className="font-body text-[12.5px] text-[#0D8073] leading-[1.5]">
                Payment will be processed after job completion. You can cancel up to 2 hours before
                the scheduled time.
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Action bar */}
      <div
        className="absolute bottom-0 left-0 right-0 px-4 pt-3.5 pb-7 bg-white border-t border-[#E2DDD8]"
        style={{ paddingBottom: 'calc(28px + env(safe-area-inset-bottom))' }}
      >
        {step < 3 ? (
          <GrabBtn
            label={step === 1 ? 'Continue' : 'Review Booking'}
            onClick={() => setStep((step + 1) as typeof step)}
            disabled={!canProceed}
            color="#12A898"
          />
        ) : (
          <GrabBtn
            label={`Confirm Booking • ${formatPHP(totalCost)}`}
            onClick={handleConfirm}
            color="#12A898"
            icon={CheckCircle2}
          />
        )}
      </div>
    </div>
  );
};
