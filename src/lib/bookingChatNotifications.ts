/**
 * In-chat pings for booking workflow (Firestore messages, type system).
 */

import type { UserProfile } from '../types/matching';
import {
  clientBeginBookingCheckIn,
  clientCompleteBookingJob,
  clientStartBookingJob,
  fetchBooking,
  workerRespondToBooking,
  type BookingCompletionPayload,
} from './bookingAPI';
import { getUserProfile, mergeBookingDatesIntoWorkerBlockedCalendar } from './userAPI';
import { formatPHP } from './utils';
import { getOrCreateConversation, sendMessage } from './messagingAPI';
import { 
  getWorkThreadByBookingId,
  recordCheckInEvidence,
  recordWorkStarted,
  recordWorkCompleted,
  addWorkThreadEvent,
} from './workThreadAPI';
import type { CheckInEvidence } from '../types/workThread';
import { Timestamp } from 'firebase/firestore';
import { logger } from '../utils/logger';

type Participant = { name: string; photoURL: string; skills: string[] };

function asParticipant(profile: Pick<UserProfile, 'id' | 'name' | 'photoURL' | 'skills'>): Participant {
  return {
    name: profile.name || 'User',
    photoURL: profile.photoURL || '',
    skills: profile.skills?.length ? profile.skills : [],
  };
}

export async function pingWorkerChatForNewBooking(args: {
  bookingId: string;
  hirer: Pick<UserProfile, 'id' | 'name' | 'photoURL' | 'skills'>;
  worker: Pick<UserProfile, 'id' | 'name' | 'photoURL' | 'skills'>;
  totalSnapshot: number;
  bookingDays: number;
}): Promise<void> {
  const convId = await getOrCreateConversation(
    args.hirer.id,
    args.worker.id,
    asParticipant(args.hirer),
    asParticipant(args.worker),
  );
  const dayLabel = args.bookingDays === 1 ? 'day' : 'days';
  const text = `📋 ${args.hirer.name} sent a booking request (${formatPHP(args.totalSnapshot)}, ${args.bookingDays} ${dayLabel}). Respond using the card below.`;
  await sendMessage(convId, args.hirer.id, args.worker.id, text, 'system', {
    bookingId: args.bookingId,
    bookingEvent: 'booking_created',
  });
}

export async function pingClientChatForBookingResponse(args: {
  bookingId: string;
  client: Pick<UserProfile, 'id' | 'name' | 'photoURL' | 'skills'>;
  worker: Pick<UserProfile, 'id' | 'name' | 'photoURL' | 'skills'>;
  decision: 'confirmed' | 'declined' | 'changes_requested';
  workerMessage?: string;
}): Promise<void> {
  const convId = await getOrCreateConversation(
    args.client.id,
    args.worker.id,
    asParticipant(args.client),
    asParticipant(args.worker),
  );
  const msgTrim = (args.workerMessage ?? '').trim();
  const suffix = msgTrim ? ` "${msgTrim.slice(0, 180)}${msgTrim.length > 180 ? '…' : ''}"` : '';
  let text: string;
  let bookingEvent:
    | 'booking_confirmed'
    | 'booking_declined'
    | 'booking_changes_requested';
  if (args.decision === 'confirmed') {
    text = `✅ ${args.worker.name} accepted the booking${suffix}`;
    bookingEvent = 'booking_confirmed';
  } else if (args.decision === 'declined') {
    text = `❌ ${args.worker.name} declined the booking.${suffix}`;
    bookingEvent = 'booking_declined';
  } else {
    text = `✏️ ${args.worker.name} requested changes.${suffix}`;
    bookingEvent = 'booking_changes_requested';
  }
  await sendMessage(convId, args.worker.id, args.client.id, text, 'system', {
    bookingId: args.bookingId,
    bookingEvent,
  });
}

/** Update booking + ping client conversation (reuse from inbox & chat booking card). */
export async function completeWorkerBookingResponse(args: {
  bookingId: string;
  workerId: string;
  clientId: string;
  decision: 'confirmed' | 'declined' | 'changes_requested';
  workerMessage?: string;
}): Promise<void> {
  await workerRespondToBooking({
    bookingId: args.bookingId,
    workerId: args.workerId,
    decision: args.decision,
    workerMessage: args.workerMessage,
  });
  if (args.decision === 'confirmed') {
    try {
      const booked = await fetchBooking(args.bookingId);
      if (booked?.bookingDateKeys?.length) {
        await mergeBookingDatesIntoWorkerBlockedCalendar(args.workerId, booked.bookingDateKeys);
      }
    } catch (e) {
      console.warn('completeWorkerBookingResponse calendar merge failed:', e);
    }
  }
  try {
    const [clientProfile, workerProfile] = await Promise.all([
      getUserProfile(args.clientId),
      getUserProfile(args.workerId),
    ]);
    if (clientProfile && workerProfile) {
      await pingClientChatForBookingResponse({
        bookingId: args.bookingId,
        client: {
          id: clientProfile.id,
          name: clientProfile.name,
          photoURL: clientProfile.photoURL || '',
          skills: clientProfile.skills ?? [],
        },
        worker: {
          id: workerProfile.id,
          name: workerProfile.name,
          photoURL: workerProfile.photoURL || '',
          skills: workerProfile.skills ?? [],
        },
        decision: args.decision,
        workerMessage: args.workerMessage,
      });
    }
  } catch (e) {
    console.warn('completeWorkerBookingResponse chat ping failed:', e);
  }
}

export async function clientStartBookingLifecycle(bookingId: string, clientId: string): Promise<void> {
  await clientStartBookingJob(bookingId, clientId);
  const booking = await fetchBooking(bookingId);
  if (!booking) return;
  const [clientProfile, workerProfile] = await Promise.all([
    getUserProfile(booking.clientId),
    getUserProfile(booking.workerId),
  ]);
  if (!clientProfile || !workerProfile) return;
  const convId = await getOrCreateConversation(
    booking.clientId,
    booking.workerId,
    asParticipant(clientProfile),
    asParticipant(workerProfile),
  );
  const text = `🏁 ${clientProfile.name} started the work. The worker sees this status as read-only.`;
  await sendMessage(convId, booking.clientId, booking.workerId, text, 'system', {
    bookingId,
    bookingEvent: 'booking_started',
  });
}

/**
 * New V2: Verified start with work-thread integration
 * Records check-in evidence, starts work, and logs to work thread
 */
export async function clientVerifiedStartWorkflow(args: {
  bookingId: string;
  clientId: string;
  checkInData: {
    qrCode: string;
    pin: string;
    timestamp: Date;
    location: { lat: number; lng: number };
    proximityVerified: boolean;
    distance: number | null;
  };
}): Promise<void> {
  const { bookingId, clientId, checkInData } = args;

  // Get work thread for this booking
  const workThread = await getWorkThreadByBookingId(bookingId);
  if (!workThread) {
    logger.error('[VerifiedStart] No work thread found for booking', { bookingId });
    throw new Error('Work thread not found. Cannot start work without work thread.');
  }

  // Build check-in evidence
  const evidence: CheckInEvidence = {
    method: 'qr',
    qrCode: checkInData.qrCode,
    pin: checkInData.pin,
    verifiedBy: clientId,
    verifiedAt: Timestamp.fromDate(checkInData.timestamp),
    location: {
      lat: checkInData.location.lat,
      lng: checkInData.location.lng,
    },
    deviceInfo: {
      platform: navigator.platform || 'unknown',
      timestamp: new Date().toISOString(),
    },
  };

  // Record check-in evidence in work thread
  await recordCheckInEvidence(workThread.id, evidence);
  logger.info('[VerifiedStart] Check-in evidence recorded', { 
    workThreadId: workThread.id, 
    bookingId 
  });

  // Move booking to in_progress
  await clientStartBookingJob(bookingId, clientId);
  logger.info('[VerifiedStart] Booking moved to in_progress', { bookingId });

  // Record work started in work thread
  await recordWorkStarted(workThread.id, clientId);
  logger.info('[VerifiedStart] Work started recorded', { workThreadId: workThread.id });

  // Optionally notify in relationship chat (transitional - could be removed later)
  const booking = await fetchBooking(bookingId);
  if (booking) {
    const [clientProfile, workerProfile] = await Promise.all([
      getUserProfile(booking.clientId),
      getUserProfile(booking.workerId),
    ]);
    if (clientProfile && workerProfile) {
      const convId = await getOrCreateConversation(
        booking.clientId,
        booking.workerId,
        asParticipant(clientProfile),
        asParticipant(workerProfile),
      );
      const text = `✅ ${clientProfile.name} verified check-in and started work. View work thread for details.`;
      await sendMessage(convId, booking.clientId, booking.workerId, text, 'system', {
        bookingId,
        bookingEvent: 'booking_started',
      });
    }
  }
}

export async function clientInitiateBookingCheckInLifecycle(
  bookingId: string,
  clientId: string,
): Promise<void> {
  const booking = await clientBeginBookingCheckIn(bookingId, clientId);
  if (!booking) return;
  const [clientProfile, workerProfile] = await Promise.all([
    getUserProfile(booking.clientId),
    getUserProfile(booking.workerId),
  ]);
  if (!clientProfile || !workerProfile) return;
  const convId = await getOrCreateConversation(
    booking.clientId,
    booking.workerId,
    asParticipant(clientProfile),
    asParticipant(workerProfile),
  );
  const text = `🛡️ ${clientProfile.name} started verified check-in. Open the booking card to complete the QR check-in and begin work.`;
  await sendMessage(convId, booking.clientId, booking.workerId, text, 'system', {
    bookingId,
    bookingEvent: 'booking_check_in_pending',
  });
}

export async function clientCompleteBookingLifecycle(
  bookingId: string,
  clientId: string,
  completion: BookingCompletionPayload,
): Promise<void> {
  const before = await fetchBooking(bookingId);
  if (!before) throw new Error('Booking not found.');
  
  // Complete the booking
  await clientCompleteBookingJob(bookingId, clientId, completion);

  // Record completion in work thread
  const workThread = await getWorkThreadByBookingId(bookingId);
  if (workThread) {
    await recordWorkCompleted(workThread.id, clientId);
    logger.info('[BookingComplete] Work completion recorded in thread', { 
      workThreadId: workThread.id, 
      bookingId 
    });
  }

  const [clientProfile, workerProfile] = await Promise.all([
    getUserProfile(before.clientId),
    getUserProfile(before.workerId),
  ]);
  if (!clientProfile || !workerProfile) return;
  
  // Optionally notify in relationship chat (transitional)
  const convId = await getOrCreateConversation(
    before.clientId,
    before.workerId,
    asParticipant(clientProfile),
    asParticipant(workerProfile),
  );
  const rehire = completion.wouldRehire
    ? 'Would hire again.'
    : 'Would not rehire at this time.';
  const stars = '⭐'.repeat(Math.min(5, Math.max(1, Math.round(completion.rating))));
  const text = `🏁 ${clientProfile.name} completed the work (${formatPHP(before.totalSnapshot)}).\n${stars} ${completion.rating}/5\n${rehire}\n\nView work thread for complete details.`;
  await sendMessage(convId, before.clientId, before.workerId, text, 'system', {
    bookingId,
    bookingEvent: 'booking_completed',
  });
}
