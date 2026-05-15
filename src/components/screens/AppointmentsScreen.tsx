/**
 * Appointments Screen
 * Dedicated tab with calendar view for managing work appointments
 * Shows appointment requests, confirmed appointments, and calendar
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  PhilippinePeso,
  User,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import type { Appointment, AppointmentStatus } from '../../types/workflow';

interface AppointmentsScreenProps {
  appointments: Appointment[];
  userType: 'hiring-manager' | 'worker';
  onAcceptAppointment: (appointmentId: string) => void;
  onDeclineAppointment: (appointmentId: string, reason?: string) => void;
  onCounterOffer: (
    appointmentId: string,
    newDate: string,
    newTime: string,
    reason?: string,
  ) => void;
  onCancelAppointment: (appointmentId: string) => void;
  onViewChat: (appointmentId: string) => void;
  onBack: () => void;
}

export const AppointmentsScreen: React.FC<AppointmentsScreenProps> = ({
  appointments,
  userType,
  onAcceptAppointment,
  onDeclineAppointment,
  onCounterOffer,
  onCancelAppointment,
  onViewChat,
  onBack,
}) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  // Filter appointments by status
  const pendingAppointments = appointments.filter((a) => a.status === 'pending');
  const confirmedAppointments = appointments.filter((a) => a.status === 'accepted');
  const pastAppointments = appointments.filter((a) => a.status === 'completed');

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const formatTime = (timeStr: string) => {
    return timeStr;
  };

  const getStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-a50/10 text-a50 border-a50/30';
      case 'accepted':
        return 'bg-pos/10 text-pos border-pos/30';
      case 'declined':
        return 'bg-neg/10 text-neg border-neg/30';
      case 'cancelled':
        return 'bg-i3/10 text-i3 border-i3/30';
      case 'completed':
        return 'bg-d60/10 text-d60 border-d60/30';
    }
  };

  const getStatusText = (status: AppointmentStatus) => {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'accepted':
        return 'Confirmed';
      case 'declined':
        return 'Declined';
      case 'cancelled':
        return 'Cancelled';
      case 'completed':
        return 'Completed';
    }
  };

  const handleDeclineWithReason = () => {
    if (selectedAppointment) {
      onDeclineAppointment(selectedAppointment.id, declineReason || undefined);
      setShowDeclineModal(false);
      setDeclineReason('');
      setSelectedAppointment(null);
    }
  };

  return (
    <div className="absolute inset-0 bg-bg flex flex-col">
      {/* Header */}
      <div className="bg-wh border-b border-line px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 hover:bg-d10 rounded-xl transition-colors"
            aria-label="Go back"
          >
            <ChevronLeft className="w-5 h-5 text-i1" />
          </button>
          <div>
            <h1 className="font-brand text-xl font-bold text-i0">Appointments</h1>
            <p className="font-body text-xs text-i2 mt-0.5">
              {pendingAppointments.length} pending, {confirmedAppointments.length} confirmed
            </p>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-2 bg-bg rounded-xl p-1">
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              'px-3 py-1.5 rounded-lg font-body text-sm font-semibold transition-colors',
              viewMode === 'list' ? 'bg-d60 text-wh' : 'text-i2 hover:bg-d10',
            )}
          >
            List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={cn(
              'px-3 py-1.5 rounded-lg font-body text-sm font-semibold transition-colors',
              viewMode === 'calendar' ? 'bg-d60 text-wh' : 'text-i2 hover:bg-d10',
            )}
          >
            Calendar
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {viewMode === 'list' ? (
          <div className="p-5 space-y-6">
            {/* Pending Requests */}
            {pendingAppointments.length > 0 && (
              <section>
                <h2 className="font-brand text-lg font-bold text-i0 mb-3">Pending Requests</h2>
                <div className="space-y-3">
                  {pendingAppointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      userType={userType}
                      onAccept={() => onAcceptAppointment(appointment.id)}
                      onDecline={() => {
                        setSelectedAppointment(appointment);
                        setShowDeclineModal(true);
                      }}
                      onViewDetails={() => setSelectedAppointment(appointment)}
                      onViewChat={() => onViewChat(appointment.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Confirmed Appointments */}
            {confirmedAppointments.length > 0 && (
              <section>
                <h2 className="font-brand text-lg font-bold text-i0 mb-3">Confirmed</h2>
                <div className="space-y-3">
                  {confirmedAppointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      userType={userType}
                      onCancel={() => onCancelAppointment(appointment.id)}
                      onViewDetails={() => setSelectedAppointment(appointment)}
                      onViewChat={() => onViewChat(appointment.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Past Appointments */}
            {pastAppointments.length > 0 && (
              <section>
                <h2 className="font-brand text-lg font-bold text-i0 mb-3">Past</h2>
                <div className="space-y-3">
                  {pastAppointments.map((appointment) => (
                    <AppointmentCard
                      key={appointment.id}
                      appointment={appointment}
                      userType={userType}
                      onViewDetails={() => setSelectedAppointment(appointment)}
                      onViewChat={() => onViewChat(appointment.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Empty State */}
            {appointments.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 px-5">
                <div className="w-20 h-20 bg-d10 rounded-full flex items-center justify-center mb-4">
                  <CalendarIcon className="w-10 h-10 text-d60" />
                </div>
                <h3 className="font-brand text-xl font-bold text-i0 mb-2">No Appointments Yet</h3>
                <p className="font-body text-sm text-i2 text-center max-w-md">
                  {userType === 'hiring-manager'
                    ? 'Start matching with workers to schedule appointments.'
                    : 'Appointment requests will appear here once hiring managers reach out.'}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-5">
            <CalendarView
              appointments={confirmedAppointments}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onSelectAppointment={setSelectedAppointment}
            />
          </div>
        )}
      </div>

      {/* Appointment Detail Modal */}
      <AnimatePresence>
        {selectedAppointment && !showDeclineModal && (
          <AppointmentDetailModal
            appointment={selectedAppointment}
            userType={userType}
            onClose={() => setSelectedAppointment(null)}
            onAccept={() => {
              onAcceptAppointment(selectedAppointment.id);
              setSelectedAppointment(null);
            }}
            onDecline={() => {
              setShowDeclineModal(true);
            }}
            onCancel={() => {
              onCancelAppointment(selectedAppointment.id);
              setSelectedAppointment(null);
            }}
            onViewChat={() => onViewChat(selectedAppointment.id)}
          />
        )}
      </AnimatePresence>

      {/* Decline Modal */}
      <AnimatePresence>
        {showDeclineModal && selectedAppointment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-i0/60 backdrop-blur-sm flex items-center justify-center p-5 z-50"
            onClick={() => setShowDeclineModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-wh rounded-3xl shadow-xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-brand text-xl font-bold text-i0 mb-2">Decline Appointment</h3>
              <p className="font-body text-sm text-i2 mb-4">
                Let them know why you can't make it (optional)
              </p>

              <textarea
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="I'm unavailable on that date..."
                className="w-full bg-bg border border-line rounded-2xl px-4 py-3 font-body text-sm text-i0 placeholder:text-i3 focus:outline-none focus:ring-2 focus:ring-d60 min-h-[100px] resize-none"
              />

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowDeclineModal(false);
                    setDeclineReason('');
                  }}
                  className="flex-1 py-3 bg-bg border border-line rounded-xl font-body font-bold text-sm text-i1 hover:bg-d10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeclineWithReason}
                  className="flex-1 py-3 bg-neg text-wh rounded-xl font-body font-bold text-sm hover:bg-neg/90 transition-colors"
                >
                  Decline
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Appointment Card Component
interface AppointmentCardProps {
  appointment: Appointment;
  userType: 'hiring-manager' | 'worker';
  onAccept?: () => void;
  onDecline?: () => void;
  onCancel?: () => void;
  onViewDetails: () => void;
  onViewChat: () => void;
}

const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  userType,
  onAccept,
  onDecline,
  onCancel,
  onViewDetails,
  onViewChat,
}) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-a50/10 text-a50 border-a50/30';
      case 'accepted':
        return 'bg-pos/10 text-pos border-pos/30';
      case 'declined':
        return 'bg-neg/10 text-neg border-neg/30';
      case 'cancelled':
        return 'bg-i3/10 text-i3 border-i3/30';
      case 'completed':
        return 'bg-d60/10 text-d60 border-d60/30';
    }
  };

  const getStatusText = (status: AppointmentStatus) => {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'accepted':
        return 'Confirmed';
      case 'declined':
        return 'Declined';
      case 'cancelled':
        return 'Cancelled';
      case 'completed':
        return 'Completed';
    }
  };

  const showActions = appointment.status === 'pending' && userType === 'worker';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-wh border border-line rounded-2xl p-4 hover:shadow-md transition-shadow"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="font-brand text-base font-bold text-i0 mb-1">{appointment.jobTitle}</h3>
          <div className="flex items-center gap-2 text-xs text-i2 font-body">
            <User className="w-3.5 h-3.5" />
            <span>
              {userType === 'hiring-manager' ? 'Worker' : 'Hiring Manager'} • ID:{' '}
              {userType === 'hiring-manager'
                ? appointment.workerId.slice(0, 8)
                : appointment.hiringManagerId.slice(0, 8)}
            </span>
          </div>
        </div>
        <span
          className={cn(
            'px-2.5 py-1 rounded-full text-xs font-body font-bold border',
            getStatusColor(appointment.status),
          )}
        >
          {getStatusText(appointment.status)}
        </span>
      </div>

      {/* Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm font-body text-i1">
          <CalendarIcon className="w-4 h-4 text-d60" />
          <span>
            {formatDate(appointment.proposedDate)} at {appointment.proposedTime}
          </span>
          <span className="text-i3">•</span>
          <span className="text-i2">{appointment.duration}h</span>
        </div>

        <div className="flex items-center gap-2 text-sm font-body text-i1">
          <MapPin className="w-4 h-4 text-d60" />
          <span className="line-clamp-1">{appointment.location.address}</span>
        </div>

        <div className="flex items-center gap-2 text-sm font-body text-i1">
          <PhilippinePeso className="w-4 h-4 text-g50" />
          <span className="font-bold text-g50">₱{appointment.agreedRate.toFixed(2)}/hr</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        {showActions && onAccept && onDecline && (
          <>
            <button
              onClick={onAccept}
              className="flex-1 py-2.5 bg-d60 text-wh rounded-xl font-body font-bold text-sm flex items-center justify-center gap-2 hover:bg-d60/90 transition-colors"
            >
              <Check className="w-4 h-4" />
              Accept
            </button>
            <button
              onClick={onDecline}
              className="flex-1 py-2.5 bg-bg border border-line text-i1 rounded-xl font-body font-bold text-sm flex items-center justify-center gap-2 hover:bg-neg/10 transition-colors"
            >
              <X className="w-4 h-4" />
              Decline
            </button>
          </>
        )}

        {!showActions && (
          <>
            <button
              onClick={onViewDetails}
              className="flex-1 py-2.5 bg-d10 text-d60 rounded-xl font-body font-bold text-sm hover:bg-d20 transition-colors"
            >
              View Details
            </button>
            <button
              onClick={onViewChat}
              className="px-4 py-2.5 bg-bg border border-line text-i1 rounded-xl flex items-center justify-center hover:bg-d10 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          </>
        )}

        {appointment.status === 'accepted' && onCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2.5 bg-bg border border-neg/30 text-neg rounded-xl font-body font-bold text-sm hover:bg-neg/10 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>
    </motion.div>
  );
};

// Appointment Detail Modal (More details view)
interface AppointmentDetailModalProps {
  appointment: Appointment;
  userType: 'hiring-manager' | 'worker';
  onClose: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
  onCancel?: () => void;
  onViewChat: () => void;
}

const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  appointment,
  userType,
  onClose,
  onAccept,
  onDecline,
  onCancel,
  onViewChat,
}) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-PH', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 bg-i0/60 backdrop-blur-sm flex items-end md:items-center justify-center z-40"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="bg-wh rounded-t-3xl md:rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-wh border-b border-line px-6 py-4 flex items-center justify-between z-10">
          <h2 className="font-brand text-xl font-bold text-i0">Appointment Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-d10 rounded-xl transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-i1" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Job Info */}
          <section>
            <h3 className="font-brand text-lg font-bold text-i0 mb-3">{appointment.jobTitle}</h3>
            <p className="font-body text-sm text-i1 leading-relaxed">
              {appointment.jobDescription}
            </p>
          </section>

          {/* Schedule */}
          <section className="bg-d10 rounded-2xl p-4">
            <h4 className="font-brand text-sm font-bold text-i0 mb-3 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-d60" />
              Schedule
            </h4>
            <div className="space-y-2 font-body text-sm">
              <div className="flex justify-between">
                <span className="text-i2">Date</span>
                <span className="text-i0 font-semibold">
                  {formatDate(appointment.proposedDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-i2">Time</span>
                <span className="text-i0 font-semibold">{appointment.proposedTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-i2">Duration</span>
                <span className="text-i0 font-semibold">{appointment.duration} hours</span>
              </div>
            </div>
          </section>

          {/* Location */}
          <section className="bg-bg rounded-2xl p-4">
            <h4 className="font-brand text-sm font-bold text-i0 mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-d60" />
              Location
            </h4>
            <p className="font-body text-sm text-i1">{appointment.location.address}</p>
          </section>

          {/* Rate */}
          <section className="bg-g10 rounded-2xl p-4">
            <h4 className="font-brand text-sm font-bold text-i0 mb-3 flex items-center gap-2">
              <PhilippinePeso className="w-4 h-4 text-g50" />
              Agreed Rate
            </h4>
            <div className="flex items-baseline gap-2">
              <span className="font-brand text-3xl font-bold text-g50">
                ₱{appointment.agreedRate.toFixed(2)}
              </span>
              <span className="font-body text-sm text-i2">per hour</span>
            </div>
            <p className="font-body text-xs text-i2 mt-2">
              Estimated total: ₱{(appointment.agreedRate * appointment.duration).toFixed(2)} for{' '}
              {appointment.duration}h
            </p>
          </section>

          {/* Notes */}
          {((userType === 'worker' && appointment.hiringManagerNotes) ||
            (userType === 'hiring-manager' && appointment.workerNotes)) && (
            <section className="bg-bg rounded-2xl p-4">
              <h4 className="font-brand text-sm font-bold text-i0 mb-2">Notes</h4>
              <p className="font-body text-sm text-i1 leading-relaxed">
                {userType === 'worker' ? appointment.hiringManagerNotes : appointment.workerNotes}
              </p>
            </section>
          )}
        </div>

        {/* Actions */}
        <div className="sticky bottom-0 bg-wh border-t border-line px-6 py-4 flex gap-3">
          {appointment.status === 'pending' && userType === 'worker' && onAccept && onDecline && (
            <>
              <button
                onClick={onDecline}
                className="flex-1 py-3 bg-bg border border-line text-i1 rounded-xl font-body font-bold hover:bg-neg/10 transition-colors"
              >
                Decline
              </button>
              <button
                onClick={onAccept}
                className="flex-1 py-3 bg-d60 text-wh rounded-xl font-body font-bold hover:bg-d60/90 transition-colors"
              >
                Accept Appointment
              </button>
            </>
          )}

          {appointment.status === 'accepted' && (
            <>
              <button
                onClick={onViewChat}
                className="flex-1 py-3 bg-d60 text-wh rounded-xl font-body font-bold hover:bg-d60/90 transition-colors"
              >
                Open Chat
              </button>
              {onCancel && (
                <button
                  onClick={onCancel}
                  className="px-4 py-3 bg-bg border border-neg/30 text-neg rounded-xl font-body font-bold hover:bg-neg/10 transition-colors"
                >
                  Cancel
                </button>
              )}
            </>
          )}

          {(appointment.status === 'completed' ||
            appointment.status === 'declined' ||
            appointment.status === 'cancelled') && (
            <button
              onClick={onClose}
              className="flex-1 py-3 bg-d10 text-d60 rounded-xl font-body font-bold hover:bg-d20 transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// Simple Calendar View Component
interface CalendarViewProps {
  appointments: Appointment[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onSelectAppointment: (appointment: Appointment) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({
  appointments,
  selectedDate,
  onSelectDate,
  onSelectAppointment,
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Get appointments for selected date
  const appointmentsForDate = appointments.filter((appointment) => {
    const appointmentDate = new Date(appointment.proposedDate);
    return (
      appointmentDate.toDateString() === selectedDate.toDateString() &&
      appointment.status === 'accepted'
    );
  });

  // Simple calendar grid (just showing dates with appointments)
  return (
    <div className="space-y-6">
      {/* Month Navigation */}
      <div className="flex items-center justify-between">
        <h3 className="font-brand text-xl font-bold text-i0">
          {currentMonth.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => {
              const newMonth = new Date(currentMonth);
              newMonth.setMonth(newMonth.getMonth() - 1);
              setCurrentMonth(newMonth);
            }}
            className="p-2 hover:bg-d10 rounded-xl transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-i1" />
          </button>
          <button
            onClick={() => {
              const newMonth = new Date(currentMonth);
              newMonth.setMonth(newMonth.getMonth() + 1);
              setCurrentMonth(newMonth);
            }}
            className="p-2 hover:bg-d10 rounded-xl transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-i1" />
          </button>
        </div>
      </div>

      {/* Appointments for Selected Date */}
      {appointmentsForDate.length > 0 && (
        <div className="bg-d10 rounded-2xl p-4">
          <h4 className="font-brand text-sm font-bold text-i0 mb-3">
            {selectedDate.toLocaleDateString('en-PH', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </h4>
          <div className="space-y-2">
            {appointmentsForDate.map((appointment) => (
              <button
                key={appointment.id}
                onClick={() => onSelectAppointment(appointment)}
                className="w-full text-left bg-wh rounded-xl p-3 hover:bg-d20 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-body text-sm font-bold text-i0">{appointment.jobTitle}</p>
                    <div className="flex items-center gap-2 text-xs text-i2 mt-1">
                      <Clock className="w-3 h-3" />
                      <span>{appointment.proposedTime}</span>
                      <span>•</span>
                      <span>{appointment.duration}h</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-i3" />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {appointmentsForDate.length === 0 && (
        <div className="bg-bg rounded-2xl p-8 text-center">
          <CalendarIcon className="w-12 h-12 text-i3 mx-auto mb-3" />
          <p className="font-body text-sm text-i2">No appointments on this date</p>
        </div>
      )}
    </div>
  );
};
