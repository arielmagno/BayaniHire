/**
 * In-chat pings for booking workflow (Firestore messages, type system).
 */

import type { UserProfile } from '../types/matching';
import {
  clientCompleteBookingJob,
  clientStartBookingJob,
  fetchBooking,
  workerRespondToBooking,
  type BookingCompletionPayload,
} from './bookingAPI';
import { getUserProfile, mergeBookingDatesIntoWorkerBlockedCalendar } from './userAPI';
import { formatPHP } from './utils';
import { getOrCreateConversation, sendMessage } from './messagingAPI';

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
  const text = `📋 ${args.hirer.name} ay nagpadala ng booking (${formatPHP(args.totalSnapshot)}, ${args.bookingDays} araw). Sagutan gamit ang card sa ibaba.`;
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
    text = `✅ Tinanggap ni ${args.worker.name} ang booking${suffix}`;
    bookingEvent = 'booking_confirmed';
  } else if (args.decision === 'declined') {
    text = `❌ Tinanggihan ni ${args.worker.name} ang booking.${suffix}`;
    bookingEvent = 'booking_declined';
  } else {
    text = `✏️ Humiling ng pagbabago si ${args.worker.name}.${suffix}`;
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
  const text = `🏁 Sinimulan ni ${clientProfile.name} ang trabaho. Makikita mo ang status na read-only bilang manggagawa.`;
  await sendMessage(convId, booking.clientId, booking.workerId, text, 'system', {
    bookingId,
    bookingEvent: 'booking_started',
  });
}

export async function clientCompleteBookingLifecycle(
  bookingId: string,
  clientId: string,
  completion: BookingCompletionPayload,
): Promise<void> {
  const before = await fetchBooking(bookingId);
  if (!before) throw new Error('Walang booking.');
  await clientCompleteBookingJob(bookingId, clientId, completion);

  const [clientProfile, workerProfile] = await Promise.all([
    getUserProfile(before.clientId),
    getUserProfile(before.workerId),
  ]);
  if (!clientProfile || !workerProfile) return;
  const convId = await getOrCreateConversation(
    before.clientId,
    before.workerId,
    asParticipant(clientProfile),
    asParticipant(workerProfile),
  );
  const rehire = completion.wouldRehire
    ? 'Gusto kong i-rehire sa susunod.'
    : 'Hindi muna ire-rehire sa ngayon.';
  const stars = '⭐'.repeat(Math.min(5, Math.max(1, Math.round(completion.rating))));
  const text = `🏁 Tinapos na ni ${clientProfile.name} ang trabaho (${formatPHP(before.totalSnapshot)}).\n${stars} ${completion.rating}/5\n${rehire}\n\nTingnan ang buong feedback sa profile mo → tab na Mga Trabaho.`;
  await sendMessage(convId, before.clientId, before.workerId, text, 'system', {
    bookingId,
    bookingEvent: 'booking_completed',
  });
}
