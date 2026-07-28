import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { alignAvailableNowWithToday } from '../../lib/availabilityTodaySync';
import { updateAvailabilityCalendar } from '../../lib/userAPI';
import type { AvailabilityCalendar } from '../../types/matching';
import { useErrorToast } from '../ui';
import { AvailabilityCalendar as AvailabilityCalendarView } from './AvailabilityCalendar';

const DEFAULT_WEEKLY: AvailabilityCalendar['weeklySchedule'] = {
  monday: [{ startTime: '09:00', endTime: '17:00' }],
  tuesday: [{ startTime: '09:00', endTime: '17:00' }],
  wednesday: [{ startTime: '09:00', endTime: '17:00' }],
  thursday: [{ startTime: '09:00', endTime: '17:00' }],
  friday: [{ startTime: '09:00', endTime: '17:00' }],
  saturday: [],
  sunday: [],
};

function normalizeCalendar(cal?: Partial<AvailabilityCalendar> | null): AvailabilityCalendar {
  return {
    blockedDates: Array.isArray(cal?.blockedDates) ? [...cal!.blockedDates] : [],
    weeklySchedule: {
      monday: cal?.weeklySchedule?.monday?.length ? [...cal!.weeklySchedule.monday] : DEFAULT_WEEKLY.monday,
      tuesday: cal?.weeklySchedule?.tuesday?.length
        ? [...cal!.weeklySchedule.tuesday]
        : DEFAULT_WEEKLY.tuesday,
      wednesday: cal?.weeklySchedule?.wednesday?.length
        ? [...cal!.weeklySchedule.wednesday]
        : DEFAULT_WEEKLY.wednesday,
      thursday: cal?.weeklySchedule?.thursday?.length
        ? [...cal!.weeklySchedule.thursday]
        : DEFAULT_WEEKLY.thursday,
      friday: cal?.weeklySchedule?.friday?.length
        ? [...cal!.weeklySchedule.friday]
        : DEFAULT_WEEKLY.friday,
      saturday: cal?.weeklySchedule?.saturday?.length
        ? [...cal!.weeklySchedule.saturday]
        : DEFAULT_WEEKLY.saturday,
      sunday: cal?.weeklySchedule?.sunday?.length
        ? [...cal!.weeklySchedule.sunday]
        : DEFAULT_WEEKLY.sunday,
    },
    availableNow: cal?.availableNow ?? true,
    lastUpdated: new Date(),
  };
}

interface ManageAvailabilityScreenProps {
  onBack: () => void;
}

export const ManageAvailabilityScreen: React.FC<ManageAvailabilityScreenProps> = ({ onBack }) => {
  const { user, profile, refreshProfile } = useAuth();
  const { t } = useTranslation();
  const errorToast = useErrorToast();
  const saveTimer = useRef<number | null>(null);
  const savedClearTimer = useRef<number | null>(null);

  const [availability, setAvailability] = useState<AvailabilityCalendar>(() =>
    normalizeCalendar(null),
  );
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    if (!profile) return;
    setAvailability(normalizeCalendar(profile.availabilityCalendar));
  }, [profile]);

  useEffect(
    () => () => {
      if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
      if (savedClearTimer.current != null) window.clearTimeout(savedClearTimer.current);
    },
    [],
  );

  const persist = useCallback(
    (next: AvailabilityCalendar) => {
      if (!user?.uid) return;
      if (saveTimer.current != null) window.clearTimeout(saveTimer.current);
      setSaveState('saving');
      saveTimer.current = window.setTimeout(async () => {
        try {
          await updateAvailabilityCalendar(user.uid!, {
            blockedDates: next.blockedDates,
            weeklySchedule: next.weeklySchedule,
            availableNow: next.availableNow,
          });
          await refreshProfile();
          setSaveState('saved');
          if (savedClearTimer.current != null) window.clearTimeout(savedClearTimer.current);
          savedClearTimer.current = window.setTimeout(() => setSaveState('idle'), 1800);
        } catch (e) {
          console.error(e);
          setSaveState('idle');
          errorToast(t('avail.saveFailTitle'), t('avail.saveFailDesc'));
        }
      }, 450);
    },
    [user?.uid, errorToast, refreshProfile, t],
  );

  const handleChange = (next: AvailabilityCalendar) => {
    const aligned = alignAvailableNowWithToday({ ...next, lastUpdated: new Date() });
    setAvailability(aligned);
    persist(aligned);
  };

  return (
    <AvailabilityCalendarView
      availability={availability}
      isEditable
      onChange={handleChange}
      onBack={onBack}
      saveState={saveState}
    />
  );
};
