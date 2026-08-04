/**
 * ChatInterfaceWrapper V2
 * Enhanced wrapper with job tracking and community features
 */

import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { effectiveOpenForWorkToday } from '../../lib/availabilityTodaySync';
import { getLatestBookingBetweenUsers, isBookableWorkerProfile } from '../../lib/bookingAPI';
import {
  applyToJobFromChat,
  getActiveJobPostsForClient,
  getAppliedJobIdsForClient,
  inviteWorkerToJobPosts,
  subscribeToWorkerClientApplications,
  type ConversationApplication,
} from '../../lib/jobInvitationAPI';
import { isApplicationLimitError } from '../../lib/applicationQuota';
import { hasOpenJobApplicationBetween, rejectJobApplication } from '../../lib/jobAPI';
import {
  markMessagesAsRead,
  messageToUI,
  sendMessage as sendMessageAPI,
  updateRateOfferStatus,
  setTypingStatus,
  subscribeToConversation,
  subscribeToMessages,
  uploadChatImage,
} from '../../lib/messagingAPI';
import { attachAgreedProposalFromRateOffer } from '../../lib/bookingTransactionAPI';
import { subscribeToUserPresence } from '../../lib/presenceAPI';
import { isConversationUnmatched, unmatchUser } from '../../lib/unmatchAPI';
import { subscribeUserProfile } from '../../lib/userAPI';
import { subscribeToActiveWorkSummary } from '../../lib/workThreadAPI';
import { formatPHP } from '../../lib/utils';
import type { JobPosting, PortfolioItem, UserProfile } from '../../types/matching';
import type { Message, UserPresence } from '../../types/messaging';
import type { ActiveWorkSummary } from '../../types/workThread';
import { ErrorPanel, useErrorToast, useSuccessToast } from '../ui';
import { ActiveWorkBanner } from '../ui/ActiveWorkBanner';
import { LogoBadge } from '../ui/Logo';
import { DeleteConversationModal } from '../modals/DeleteConversationModal';
import { ConfirmDialog } from '../modals/ConfirmDialog';
import { ChatInterfaceV2 } from './ChatInterface.v2';

interface ChatInterfaceWrapperV2Props {
  conversationId: string;
  otherUserId: string;
  onBack: () => void;
  /** When chat stays stuck loading after resume — escape to Messages list */
  onGoMessages?: () => void;
  onViewProfile: () => void;
  onViewPortfolio?: () => void;
  onCall?: () => void;
  onSchedule?: () => void;
  onShareLocation?: () => void;
  onOpenVerifiedStartFromBooking?: (bookingId: string) => Promise<void> | void;
  onOpenWorkThread?: (workThreadId: string) => void;
  onOpenBooking?: (
    prefill?: { amount: number; rateUnit?: string },
    hireFromApplication?: { jobId: string; applicationId: string; jobTitle?: string },
  ) => void; // Navigate to booking screen
  onOpenJobPostSelection?: (jobPosts: JobPosting[]) => void; // For client to invite worker
  /** SPA navigate to job detail (approve/reject applicants) — avoid full page reload */
  onViewJob?: (
    jobId: string,
    options?: { applicantId?: string; applicationId?: string },
  ) => void;
  /**
   * Whether the current user and otherUser have BOTH swiped right on each other.
   * When false, only 1 message is allowed (ice-breaker), and the input is then
   * locked with a "match first" prompt.
   */
  isMutualMatch?: boolean;
  /** Free daily application quota exhausted → Pro upgrade. */
  onRequirePremium?: () => void;
}

function isOpenForWork(profile: UserProfile | null): boolean {
  if (!profile) return false;
  if (profile.availabilityCalendar) {
    return effectiveOpenForWorkToday(profile.availabilityCalendar);
  }
  return profile.isAvailable === true || profile.availability?.availableNow === true;
}

export const ChatInterfaceWrapperV2: React.FC<ChatInterfaceWrapperV2Props> = ({
  conversationId,
  otherUserId,
  onBack,
  onGoMessages,
  onViewProfile,
  onViewPortfolio,
  onCall,
  onSchedule,
  onShareLocation,
  onOpenVerifiedStartFromBooking,
  onOpenWorkThread,
  onOpenBooking,
  onViewJob,
  isMutualMatch = true,
  onRequirePremium,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const showSuccessToast = useSuccessToast();
  const showErrorToast = useErrorToast();
  const [pendingHire, setPendingHire] = useState<{
    applicationId: string;
    jobId: string;
  } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUserPresence, setOtherUserPresence] = useState<UserPresence | null>(null);
  const [otherUserProfile, setOtherUserProfile] = useState<UserProfile | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [activeWorkSummary, setActiveWorkSummary] = useState<ActiveWorkSummary | null>(null);
  const [clientJobPosts, setClientJobPosts] = useState<JobPosting[]>([]);
  const [workerJobPosts, setWorkerJobPosts] = useState<JobPosting[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  /** False until we know which of the client's jobs this worker already applied to */
  const [workerApplyReady, setWorkerApplyReady] = useState(false);
  const [pendingApplications, setPendingApplications] = useState<
    Array<{
      id: string;
      jobId: string;
      jobTitle: string;
      appliedAt: Date;
      status: string;
      freelancerId?: string;
    }>
  >([]);
  const [isUnmatched, setIsUnmatched] = useState(false);
  const [unmatchedByMe, setUnmatchedByMe] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadStalled, setLoadStalled] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [hasBookingWorkflowAccess, setHasBookingWorkflowAccess] = useState(false);
  const [viewerIsBookedWorker, setViewerIsBookedWorker] = useState(false);
  const [applicationChatUnlocked, setApplicationChatUnlocked] = useState(false);

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const unsub = subscribeUserProfile(otherUserId, (profile) => {
      setOtherUserProfile(profile);
    });
    return unsub;
  }, [otherUserId]);

  useEffect(() => {
    if (!user?.uid) {
      setMyProfile(null);
      return;
    }
    const unsub = subscribeUserProfile(user.uid, (profile) => {
      setMyProfile(profile);
    });
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (!conversationId) return;

    setLoading(true);
    setLoadStalled(false);
    console.log('💬 Subscribing to messages for conversation:', conversationId);
    const unsubscribe = subscribeToMessages(conversationId, (updatedMessages) => {
      console.log('📩 Messages updated:', updatedMessages.length);
      setMessages(updatedMessages);
      setLoading(false);
      setLoadStalled(false);
    });

    return unsubscribe;
  }, [conversationId, retryKey]);

  useEffect(() => {
    if (!loading) {
      setLoadStalled(false);
      return;
    }
    const timer = window.setTimeout(() => setLoadStalled(true), 5000);
    return () => window.clearTimeout(timer);
  }, [loading, retryKey]);

  useEffect(() => {
    console.log('👁️ Subscribing to presence for user:', otherUserId);
    const unsubscribe = subscribeToUserPresence(otherUserId, (presence) => {
      setOtherUserPresence(presence);
    });

    return unsubscribe;
  }, [otherUserId]);

  useEffect(() => {
    if (conversationId && user) {
      markMessagesAsRead(conversationId, user.uid);
    }
  }, [conversationId, user]);

  useEffect(() => {
    if (!conversationId || !otherUserId) return;
    const unsubscribe = subscribeToConversation(conversationId, (convo) => {
      const typingMap = convo.typing || {};
      setOtherUserTyping(!!typingMap[otherUserId]);
    });
    return unsubscribe;
  }, [conversationId, otherUserId]);

  // Check for active work between users
  useEffect(() => {
    if (!user?.uid || !otherUserId || !myProfile || !otherUserProfile) return;

    // Determine client and worker roles
    const isClientToWorker =
      (myProfile.accountType === 'hiring-manager' ||
        myProfile.type === 'client' ||
        myProfile.type === 'both') &&
      (otherUserProfile.accountType === 'freelancer' ||
        otherUserProfile.type === 'worker' ||
        otherUserProfile.type === 'both');

    if (!isClientToWorker) {
      setActiveWorkSummary(null);
      return;
    }

    const unsubscribe = subscribeToActiveWorkSummary(user.uid, otherUserId, (summary) => {
      setActiveWorkSummary(summary);
    });

    return unsubscribe;
  }, [user?.uid, otherUserId, myProfile, otherUserProfile]);

  const updateTypingLocal = useCallback(
    async (isTyping: boolean) => {
      if (!user?.uid || !conversationId) return;
      if (isTypingRef.current === isTyping) return;
      isTypingRef.current = isTyping;
      try {
        await setTypingStatus(conversationId, user.uid, isTyping);
      } catch (err) {
        console.error('Error setting typing status:', err);
      }
    },
    [user?.uid, conversationId],
  );

  const handleInputChange = useCallback(
    (value: string) => {
      if (!user?.uid || !conversationId) return;
      void updateTypingLocal(true);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        void updateTypingLocal(false);
      }, 2500);
    },
    [user?.uid, conversationId, updateTypingLocal],
  );

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (user?.uid && conversationId && isTypingRef.current) {
        void setTypingStatus(conversationId, user.uid, false);
      }
    };
  }, [conversationId, user?.uid]);

  // Pinned/Archived state management
  const [isPinned, setIsPinned] = useState(false);
  const [isArchived, setIsArchived] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!conversationId || !otherUserId) return;

    const pinned = localStorage.getItem('pinnedMatches');
    if (pinned) {
      try {
        const parsed = JSON.parse(pinned);
        setIsPinned(parsed.includes(otherUserId));
      } catch (e) {
        console.error(e);
      }
    }

    const archived = localStorage.getItem('archivedConversations');
    if (archived) {
      try {
        const parsed = JSON.parse(archived);
        setIsArchived(parsed.includes(conversationId));
      } catch (e) {
        console.error(e);
      }
    }
  }, [conversationId, otherUserId]);

  const handlePinToggle = useCallback(() => {
    const pinned = localStorage.getItem('pinnedMatches');
    let pinnedList: string[] = [];
    if (pinned) {
      try {
        pinnedList = JSON.parse(pinned);
      } catch (e) {
        console.error(e);
      }
    }
    const index = pinnedList.indexOf(otherUserId);
    if (index > -1) {
      pinnedList.splice(index, 1);
      setIsPinned(false);
    } else {
      pinnedList.push(otherUserId);
      setIsPinned(true);
    }
    localStorage.setItem('pinnedMatches', JSON.stringify(pinnedList));
  }, [otherUserId]);

  const handleArchiveToggle = useCallback(() => {
    const archived = localStorage.getItem('archivedConversations');
    let archivedList: string[] = [];
    if (archived) {
      try {
        archivedList = JSON.parse(archived);
      } catch (e) {
        console.error(e);
      }
    }
    const index = archivedList.indexOf(conversationId);
    if (index > -1) {
      archivedList.splice(index, 1);
      setIsArchived(false);
    } else {
      archivedList.push(conversationId);
      setIsArchived(true);
    }
    localStorage.setItem('archivedConversations', JSON.stringify(archivedList));
  }, [conversationId]);

  const handleDeleteConversation = useCallback(() => {
    setShowDeleteConfirm(true);
  }, []);

  const confirmDeleteConversation = useCallback(() => {
    const deleted = localStorage.getItem('deletedConversations');
    let deletedList: string[] = [];
    if (deleted) {
      try {
        deletedList = JSON.parse(deleted);
      } catch (e) {
        console.error(e);
      }
    }
    if (!deletedList.includes(conversationId)) {
      deletedList.push(conversationId);
      localStorage.setItem('deletedConversations', JSON.stringify(deletedList));
    }
    setShowDeleteConfirm(false);
    onBack();
  }, [conversationId, onBack]);

  const handleSendMessage = useCallback(
    async (text: string, type?: Message['type'], metadata?: Message['metadata']) => {
      if (!user || !conversationId) return;
      const otherUserHasMessagedFirst = messages.some(
        (m) => m.senderId === otherUserId && m.type !== 'system',
      );
      const bookingWorkflowUnlocked =
        hasBookingWorkflowAccess && (!viewerIsBookedWorker || otherUserHasMessagedFirst);

      if (hasBookingWorkflowAccess && viewerIsBookedWorker && !otherUserHasMessagedFirst) {
        return;
      }

      const liveAppUnlock = pendingApplications.some((a) =>
        ['pending', 'viewed', 'shortlisted', 'accepted', 'approved'].includes(a.status),
      );
      const appUnlocked = applicationChatUnlocked || liveAppUnlock;

      // ── Pre-match 1-message gate (skip when matched / booking / job application) ──
      if (!isMutualMatch && !bookingWorkflowUnlocked && !appUnlocked) {
        const mySentCount = messages.filter(
          (m) => m.senderId === user.uid && m.type !== 'system',
        ).length;
        if (mySentCount >= 1) {
          // Already sent 1 ice-breaker — silently block.
          return;
        }
      }
      // ─────────────────────────────────────────────────────────────────────

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      void updateTypingLocal(false);

      setSending(true);
      try {
        await sendMessageAPI(conversationId, user.uid, otherUserId, text, type ?? 'text', metadata);
      } catch (error) {
        console.error('❌ Error sending message:', error);
      } finally {
        setSending(false);
      }
    },
    [
      user,
      conversationId,
      otherUserId,
      isMutualMatch,
      messages,
      updateTypingLocal,
      hasBookingWorkflowAccess,
      viewerIsBookedWorker,
      applicationChatUnlocked,
      pendingApplications,
    ],
  );

  const handleRespondToRateOffer = useCallback(
    async (messageId: string, decision: 'accepted' | 'declined') => {
      if (!user?.uid || !conversationId) return;
      try {
        const result = await updateRateOfferStatus(messageId, user.uid, decision);
        const actorName = myProfile?.name?.trim() || 'Someone';
        const amountLabel =
          result.amount > 0 ? ` of ${formatPHP(result.amount)}` : '';
        const metaBase = {
          rateOfferEvent: decision,
          actorId: user.uid,
          actorName,
          amount: result.amount > 0 ? result.amount : undefined,
        } as const;

        if (decision === 'accepted' && result.amount > 0) {
          const rateUnit =
            result.rateUnit === 'hour' || result.rateUnit === 'hr'
              ? 'hr'
              : result.rateUnit === 'day'
                ? 'day'
                : result.rateUnit === 'milestone' || result.rateUnit === 'project'
                  ? 'project'
                  : 'negotiable';
          const attached = await attachAgreedProposalFromRateOffer({
            actorId: user.uid,
            peerId: otherUserId,
            amount: result.amount,
            rateUnit,
            scope: result.text,
          });
          const viewerIsClient =
            myProfile?.accountType === 'hiring-manager' || myProfile?.type === 'client';

          await sendMessageAPI(
            conversationId,
            user.uid,
            otherUserId,
            attached
              ? `${actorName} accepted your rate offer${amountLabel}. It’s attached to your booking.`
              : viewerIsClient
                ? `${actorName} accepted the rate offer${amountLabel}. Opening booking to lock it in.`
                : `${actorName} accepted your rate offer${amountLabel}. Client can book now at this rate.`,
            'system',
            metaBase,
          );

          if (attached) {
            showSuccessToast('Offer accepted', 'Agreed rate attached to your booking.');
          } else if (viewerIsClient && onOpenBooking) {
            showSuccessToast(
              'Rate agreed',
              `Opening booking with ${formatPHP(result.amount)} prefilled.`,
            );
            onOpenBooking({ amount: result.amount, rateUnit: result.rateUnit });
          } else {
            showSuccessToast(
              'Offer accepted',
              'Waiting for the client to book at this rate.',
            );
          }
        } else {
          await sendMessageAPI(
            conversationId,
            user.uid,
            otherUserId,
            `${actorName} declined your rate offer${amountLabel}.`,
            'system',
            metaBase,
          );
          showSuccessToast('Offer declined', 'You can send a counter-offer anytime.');
        }
      } catch (error) {
        console.error('Failed to respond to rate offer:', error);
        showErrorToast(
          'Hindi na-update ang offer',
          error instanceof Error ? error.message : 'Subukan ulit.',
        );
      }
    },
    [
      user?.uid,
      conversationId,
      otherUserId,
      myProfile?.name,
      myProfile?.accountType,
      myProfile?.type,
      onOpenBooking,
      showSuccessToast,
      showErrorToast,
    ],
  );

  const handleUploadImage = useCallback(
    async (file: File) => {
      if (!user?.uid || !conversationId) return;
      setIsUploadingImage(true);
      try {
        const downloadUrl = await uploadChatImage(conversationId, file);
        await handleSendMessage('Sent an image attachment', 'image', {
          imageUrl: downloadUrl,
        });
      } catch (error) {
        console.error('❌ Error uploading chat image:', error);
      } finally {
        setIsUploadingImage(false);
      }
    },
    [user?.uid, conversationId, handleSendMessage],
  );

  const transformedMessages = messages.map((msg) => messageToUI(msg, user?.uid || ''));
  const currentUserAccountType =
    myProfile?.accountType === 'freelancer' ||
    myProfile?.accountType === 'hiring-manager'
      ? myProfile.accountType
      : myProfile?.type === 'worker' || myProfile?.type === 'client'
        ? myProfile.type
        : undefined;

  const workAvailable = isOpenForWork(otherUserProfile);
  const presenceOnline = otherUserPresence?.online === true;

  const negotiateEnabled = useMemo(() => {
    if (!myProfile || !otherUserProfile) return false;
    if (!isBookableWorkerProfile(otherUserProfile)) return false;
    return myProfile.accountType === 'hiring-manager' || myProfile.type === 'client';
  }, [myProfile, otherUserProfile]);

  /** Only hirers may accept/decline applications from chat. */
  const canDecideApplications = useMemo(() => {
    if (!myProfile) return false;
    return myProfile.accountType === 'hiring-manager' || myProfile.type === 'client';
  }, [myProfile]);

  const handleSharePortfolioItem = useCallback(
    async (item: PortfolioItem) => {
      await handleSendMessage(`Portfolio: ${item.title}`, 'text', {
        portfolioShare: {
          title: item.title,
          description: item.description,
          imageUrls: item.images,
          skills: [item.skillCategory],
        },
      });
    },
    [handleSendMessage],
  );

  // Check unmatch status
  useEffect(() => {
    if (!conversationId || !user?.uid) return;

    isConversationUnmatched(conversationId, user.uid)
      .then((result) => {
        setIsUnmatched(result.isUnmatched);
        setUnmatchedByMe(result.unmatchedByMe);
      })
      .catch((error) => {
        console.error('Failed to check unmatch status:', error);
      });
  }, [conversationId, user?.uid]);

  useEffect(() => {
    if (!user?.uid || !otherUserId) {
      setHasBookingWorkflowAccess(false);
      setViewerIsBookedWorker(false);
      return;
    }

    let cancelled = false;
    void getLatestBookingBetweenUsers(user.uid, otherUserId)
      .then((booking) => {
        if (cancelled || !booking) {
          if (!cancelled) {
            setHasBookingWorkflowAccess(false);
            setViewerIsBookedWorker(false);
          }
          return;
        }

        const unlockedStatuses = new Set(['confirmed', 'check_in_pending', 'in_progress', 'completed']);
        if (!cancelled) {
          setHasBookingWorkflowAccess(unlockedStatuses.has(booking.status));
          setViewerIsBookedWorker(booking.workerId === user.uid);
        }
      })
      .catch((error) => {
        console.error('Failed to check booking workflow access:', error);
        if (!cancelled) {
          setHasBookingWorkflowAccess(false);
          setViewerIsBookedWorker(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user?.uid, otherUserId, conversationId]);

  // Job application unlocks work chat (no swipe match required).
  useEffect(() => {
    if (!user?.uid || !otherUserId) {
      setApplicationChatUnlocked(false);
      return;
    }
    let cancelled = false;
    void hasOpenJobApplicationBetween(user.uid, otherUserId)
      .then((ok) => {
        if (!cancelled) setApplicationChatUnlocked(ok);
      })
      .catch(() => {
        if (!cancelled) setApplicationChatUnlocked(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.uid, otherUserId, conversationId, pendingApplications]);

  // Fetch job posts for action bars
  useEffect(() => {
    if (!myProfile || !otherUserProfile || !user?.uid) return;

    let cancelled = false;

    // If I'm a client and other is worker, fetch my job posts for invitation
    const iAmClient =
      myProfile.accountType === 'hiring-manager' ||
      myProfile.type === 'client' ||
      myProfile.type === 'both';
    const theyAreWorker =
      otherUserProfile.accountType === 'freelancer' ||
      otherUserProfile.type === 'worker' ||
      otherUserProfile.type === 'both';

    if (iAmClient && theyAreWorker) {
      setWorkerJobPosts([]);
      setAppliedJobIds([]);
      setWorkerApplyReady(false);
      getActiveJobPostsForClient(user.uid)
        .then((posts) => {
          if (!cancelled) setClientJobPosts(posts);
        })
        .catch((error) => console.error('Failed to fetch client job posts:', error));
    }

    // If I'm a worker and other is client, fetch their jobs + applied status together
    // so "Available Jobs" never flashes before we know the worker already applied.
    const iAmWorker =
      myProfile.accountType === 'freelancer' ||
      myProfile.type === 'worker' ||
      myProfile.type === 'both';
    const theyAreClient =
      otherUserProfile.accountType === 'hiring-manager' ||
      otherUserProfile.type === 'client' ||
      otherUserProfile.type === 'both';

    if (iAmWorker && theyAreClient) {
      setWorkerApplyReady(false);
      setWorkerJobPosts([]);
      setAppliedJobIds([]);
      setClientJobPosts([]);

      void (async () => {
        try {
          const posts = await getActiveJobPostsForClient(otherUserId);
          if (cancelled) return;
          if (posts.length === 0) {
            setWorkerJobPosts([]);
            setAppliedJobIds([]);
            setWorkerApplyReady(true);
            return;
          }
          const applied = await getAppliedJobIdsForClient(
            user.uid,
            posts.map((p) => p.id),
          );
          if (cancelled) return;
          setWorkerJobPosts(posts);
          setAppliedJobIds(applied);
          setWorkerApplyReady(true);
        } catch (error) {
          console.error('Failed to fetch worker-facing job posts:', error);
          if (!cancelled) {
            setWorkerJobPosts([]);
            setAppliedJobIds([]);
            // Fail closed: do not show Available Jobs when lookup failed
            setWorkerApplyReady(false);
          }
        }
      })();
    }

    return () => {
      cancelled = true;
    };
  }, [myProfile, otherUserProfile, user?.uid, otherUserId, conversationId]);

  // Live applications for this worker↔client pair (status sync + client decide CTAs)
  useEffect(() => {
    if (!user?.uid || !myProfile || !otherUserProfile) return;

    const iAmClient =
      myProfile.accountType === 'hiring-manager' ||
      myProfile.type === 'client' ||
      myProfile.type === 'both';
    const theyAreWorker =
      otherUserProfile.accountType === 'freelancer' ||
      otherUserProfile.type === 'worker' ||
      otherUserProfile.type === 'both';
    const iAmWorker =
      myProfile.accountType === 'freelancer' ||
      myProfile.type === 'worker' ||
      myProfile.type === 'both';
    const theyAreClient =
      otherUserProfile.accountType === 'hiring-manager' ||
      otherUserProfile.type === 'client' ||
      otherUserProfile.type === 'both';

    if (iAmClient && theyAreWorker) {
      return subscribeToWorkerClientApplications(user.uid, otherUserId, (apps) => {
        setPendingApplications(
          apps.map((a: ConversationApplication) => ({
            id: a.id,
            jobId: a.jobId,
            jobTitle: a.jobTitle,
            appliedAt: a.appliedAt,
            status: a.status,
            freelancerId: a.freelancerId,
          })),
        );
      });
    }

    if (iAmWorker && theyAreClient) {
      return subscribeToWorkerClientApplications(otherUserId, user.uid, (apps) => {
        setPendingApplications(
          apps.map((a: ConversationApplication) => ({
            id: a.id,
            jobId: a.jobId,
            jobTitle: a.jobTitle,
            appliedAt: a.appliedAt,
            status: a.status,
            freelancerId: a.freelancerId,
          })),
        );
        // Keep applied IDs in sync with live application docs
        setAppliedJobIds((prev) => {
          const fromLive = apps.map((a) => a.jobId);
          const merged = Array.from(new Set([...prev, ...fromLive]));
          return merged;
        });
      });
    }

    return undefined;
  }, [user?.uid, myProfile, otherUserProfile, otherUserId]);

  const handleAcceptApplication = useCallback(
    async (applicationId: string, jobId: string) => {
      if (!user?.uid || !canDecideApplications) return;
      // Confirmation runs through a branded dialog; the hire fires on confirm.
      setPendingHire({ applicationId, jobId });
    },
    [user?.uid, canDecideApplications],
  );

  const performHire = useCallback(async () => {
    if (!user?.uid || !pendingHire) return;
    const { applicationId, jobId } = pendingHire;
    const app = pendingApplications.find((a) => a.id === applicationId);
    setPendingHire(null);
    if (!onOpenBooking) {
      showErrorToast('Booking unavailable', 'Could not open Book this worker.');
      return;
    }
    onOpenBooking(undefined, {
      jobId,
      applicationId,
      jobTitle: app?.jobTitle,
    });
    showSuccessToast(
      'Continue to booking',
      'Set dates and send the booking request to finalize the hire.',
    );
  }, [
    user?.uid,
    pendingHire,
    pendingApplications,
    onOpenBooking,
    showSuccessToast,
    showErrorToast,
  ]);

  const handleDeclineApplication = useCallback(
    async (applicationId: string, jobId: string) => {
      if (!user?.uid || !canDecideApplications) return;
      try {
        await rejectJobApplication(jobId, user.uid, applicationId);
        showSuccessToast('Application declined', 'The worker has been notified.');
      } catch (error) {
        console.error('Failed to decline from chat:', error);
        showErrorToast(
          'Decline failed',
          error instanceof Error ? error.message : 'Please try again',
        );
        throw error;
      }
    },
    [user?.uid, canDecideApplications, showSuccessToast, showErrorToast],
  );

  // Handle job invitation
  const handleInviteWorkerToJobs = useCallback(
    async (jobPostIds: string[]) => {
      if (!user?.uid || !conversationId) return;

      try {
        await inviteWorkerToJobPosts(user.uid, otherUserId, jobPostIds, conversationId);
        console.log('✅ Worker invited to job posts');
      } catch (error) {
        console.error('Failed to invite worker:', error);
        showErrorToast(
          'Invite failed',
          error instanceof Error ? error.message : 'Failed to send invitation',
        );
      }
    },
    [user?.uid, otherUserId, conversationId, showErrorToast],
  );

  // Handle job application
  const handleApplyToJob = useCallback(
    async (jobId: string, negotiationMessage?: string) => {
      if (!user?.uid || !conversationId) return;

      try {
        await applyToJobFromChat(user.uid, jobId, conversationId, undefined, negotiationMessage);
        console.log('✅ Applied to job from chat');
        
        // Update applied job IDs immediately (live apps subscription refreshes status)
        setAppliedJobIds((prev) => [...prev, jobId]);
        
        showSuccessToast('Application sent!', 'The client will review your application.');
      } catch (error) {
        console.error('Failed to apply to job:', error);
        if (isApplicationLimitError(error)) {
          showErrorToast('Daily limit reached', error.message);
          onRequirePremium?.();
        } else {
          showErrorToast(
            'Failed to apply',
            error instanceof Error ? error.message : 'Please try again',
          );
        }
      }
    },
    [user?.uid, conversationId, showSuccessToast, showErrorToast, onRequirePremium],
  );

  // Handle unmatch
  const handleUnmatch = useCallback(async () => {
    if (!user?.uid || !conversationId) return;

    try {
      await unmatchUser(user.uid, otherUserId, conversationId);
      console.log('✅ Unmatched user');
      showSuccessToast('Unmatched', 'You have unmatched from this conversation');
      // Optionally navigate back
      setTimeout(() => onBack(), 1000); // Delay to show toast
    } catch (error) {
      console.error('Failed to unmatch:', error);
      showErrorToast('Unmatch Failed', error instanceof Error ? error.message : 'Failed to unmatch');
    }
  }, [user?.uid, otherUserId, conversationId, onBack, showSuccessToast, showErrorToast]);

  // Count how many messages the current user has sent (for pre-match gate)
  const mySentCount = useMemo(
    () => messages.filter((m) => m.senderId === user?.uid && m.type !== 'system').length,
    [messages, user?.uid],
  );
  const otherUserHasMessagedFirst = useMemo(
    () => messages.some((m) => m.senderId === otherUserId && m.type !== 'system'),
    [messages, otherUserId],
  );
  const bookingWorkflowUnlocked =
    hasBookingWorkflowAccess && (!viewerIsBookedWorker || otherUserHasMessagedFirst);
  const liveApplicationUnlock = pendingApplications.some((a) =>
    ['pending', 'viewed', 'shortlisted', 'accepted', 'approved'].includes(a.status),
  );
  const canMessageFreely =
    isMutualMatch || bookingWorkflowUnlocked || applicationChatUnlocked || liveApplicationUnlock;
  const isPreMatch = !canMessageFreely;
  const preMatchLockReason =
    hasBookingWorkflowAccess && viewerIsBookedWorker && !otherUserHasMessagedFirst
      ? 'waiting_for_client'
      : 'match_required';
  const preMatchLocked =
    preMatchLockReason === 'waiting_for_client' ? true : isPreMatch && mySentCount >= 1;
  const applicationConnectionBanner =
    !isMutualMatch &&
    !bookingWorkflowUnlocked &&
    (applicationChatUnlocked || liveApplicationUnlock);

  if (loading && !loadStalled) {
    return (
      <div data-presence="focused" className="absolute inset-0 flex items-center justify-center bg-bg font-body">
        <div className="text-center">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <Loader2 className="w-12 h-12 text-d60 animate-spin mx-auto mb-3" />
          <p className="font-body text-base text-i2">{t('messages.loadingChat')}</p>
        </div>
      </div>
    );
  }

  if (loading && loadStalled) {
    return (
      <div
        data-presence="focused"
        className="absolute inset-0 flex items-center justify-center bg-bg px-6 font-body"
      >
        <ErrorPanel
          showBrand
          title={t('empty.loadFailTitle')}
          description={t('messages.loadStalledDesc')}
          retryLabel={t('empty.retry')}
          onRetry={() => {
            setLoadStalled(false);
            setLoading(true);
            setRetryKey((k) => k + 1);
          }}
          onBack={() => {
            if (onGoMessages) onGoMessages();
            else onBack();
          }}
          backLabel={t('messages.goMessages')}
        />
      </div>
    );
  }

  return (
    <>
      {activeWorkSummary && onOpenWorkThread && (
        <ActiveWorkBanner
          summary={activeWorkSummary}
          onClick={() => onOpenWorkThread(activeWorkSummary.workThreadId)}
        />
      )}
      <ChatInterfaceV2
        matchName={otherUserProfile?.name?.trim() || 'User'}
        matchPhoto={otherUserProfile?.photoURL || ''}
        matchSkill={otherUserProfile?.skills?.[0] || 'Worker'}
        matchRating={otherUserProfile?.rating}
        matchYearsExp={otherUserProfile?.yearsOfExperience}
        matchHourlyRate={otherUserProfile?.hourlyRate}
        matchPortfolioCount={otherUserProfile?.portfolioItems?.length || 0}
        messages={transformedMessages}
        currentUserId={user?.uid ?? ''}
        currentUserAccountType={currentUserAccountType}
        workAvailable={workAvailable}
        presenceOnline={presenceOnline}
        verified={otherUserProfile?.verificationTier ?? 0}
        showNegotiate={negotiateEnabled}
        myPortfolioItems={myProfile?.portfolioItems ?? []}
        onSharePortfolioItem={handleSharePortfolioItem}
        onOpenVerifiedStartFromBooking={onOpenVerifiedStartFromBooking}
        onSendMessage={handleSendMessage}
        onRespondToRateOffer={handleRespondToRateOffer}
        onBack={onBack}
        onViewProfile={onViewProfile}
        onViewPortfolio={onViewPortfolio}
        onSchedule={onSchedule}
        onShareLocation={onShareLocation}
        isPreMatch={isPreMatch}
        preMatchLocked={preMatchLocked}
        preMatchLockReason={preMatchLockReason}
        applicationConnectionBanner={applicationConnectionBanner}
        otherUserTyping={otherUserTyping}
        onUploadImage={handleUploadImage}
        isUploadingImage={isUploadingImage}
        onInputChange={handleInputChange}
        isPinned={isPinned}
        isArchived={isArchived}
        onPinToggle={handlePinToggle}
        onArchiveToggle={handleArchiveToggle}
        onDeleteConversation={handleDeleteConversation}
        clientJobPosts={clientJobPosts}
        workerJobPosts={workerJobPosts}
        appliedJobIds={appliedJobIds}
        workerApplyReady={workerApplyReady}
        pendingApplications={pendingApplications}
        onInviteWorkerToJobs={handleInviteWorkerToJobs}
        onApplyToJob={handleApplyToJob}
        onAcceptApplication={canDecideApplications ? handleAcceptApplication : undefined}
        onDeclineApplication={canDecideApplications ? handleDeclineApplication : undefined}
        onViewJob={(jobId, options) => {
          // In-app navigation only — never a full-page load (App always provides this).
          if (onViewJob) {
            onViewJob(jobId, options);
            return;
          }
          console.warn('[chat] onViewJob handler not provided; cannot open job', jobId);
        }}
        onBookNow={onOpenBooking}
        onUnmatch={handleUnmatch}
        isUnmatched={isUnmatched}
        unmatchedByMe={unmatchedByMe}
      />
      <DeleteConversationModal
        isOpen={showDeleteConfirm}
        otherUserName={otherUserProfile?.name?.trim() || 'User'}
        onConfirm={confirmDeleteConversation}
        onClose={() => setShowDeleteConfirm(false)}
      />
      <ConfirmDialog
        isOpen={pendingHire !== null}
        title="Accept & book this worker?"
        description="You'll set dates and rate next. Other pending applicants are declined only after you send the booking request."
        confirmLabel="Accept & book"
        cancelLabel="Not yet"
        tone="default"
        onConfirm={performHire}
        onClose={() => setPendingHire(null)}
      />
    </>
  );
};
