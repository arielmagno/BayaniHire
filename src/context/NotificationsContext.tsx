import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  InAppNotification,
  NotificationType,
  subscribeToNotifications,
} from '../lib/notificationAPI';
import { getUserProfile } from '../lib/userAPI';

export interface GroupedNotification {
  id: string;
  key: string;
  type: NotificationType;
  actorName: string;
  actorId?: string;
  actorPhotoURL?: string;
  actionText: string;
  previewText: string;
  latestNotification: InAppNotification;
  notifications: InAppNotification[];
  createdAt: Date;
  totalCount: number;
  unreadCount: number;
  isRead: boolean;
}

interface NotificationsContextValue {
  notifications: InAppNotification[];
  groupedNotifications: GroupedNotification[];
  unreadCount: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

function notificationGroupKey(notification: InAppNotification): string {
  const meta = notification.metadata;
  switch (notification.type) {
    case 'message':
      return `message:${meta.conversationId ?? meta.senderId ?? notification.id}`;
    case 'job_application':
      return `job_application:${meta.jobId ?? meta.senderId ?? notification.id}`;
    case 'application_status':
    case 'application_update':
      return `application_status:${meta.applicationId ?? meta.jobId ?? notification.id}`;
    case 'skill_interest':
      return `skill_interest:${meta.offeringId ?? meta.senderId ?? notification.id}`;
    case 'job_invitation':
      return `job_invitation:${meta.invitationId ?? meta.jobId ?? notification.id}`;
    case 'emergency_broadcast':
      return `emergency_broadcast:${meta.jobId ?? notification.id}`;
    case 'invitation_response':
      return `invitation_response:${meta.invitationId ?? meta.jobId ?? notification.id}`;
    case 'worker_interest':
      return `worker_interest:${meta.jobId ?? meta.offeringId ?? meta.senderId ?? notification.id}`;
    default:
      return `${notification.type}:${notification.id}`;
  }
}

function deriveActorName(notification: InAppNotification): string {
  return notification.metadata.senderName?.trim() || 'HireHero';
}

function derivePreviewText(notification: InAppNotification): string {
  return notification.body?.trim() || notification.title?.trim() || 'Open to view details.';
}

function buildGroupedPresentation(
  latestNotification: InAppNotification,
  notifications: InAppNotification[],
  actorPhotoURL?: string,
): GroupedNotification {
  const actorName = deriveActorName(latestNotification);
  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const totalCount = notifications.length;
  const latestPreview = derivePreviewText(latestNotification);

  let actionText = latestNotification.title;
  let previewText = latestPreview;

  switch (latestNotification.type) {
    case 'message':
      actionText = unreadCount > 1 ? `sent ${unreadCount} messages` : 'sent you a message';
      previewText = latestPreview;
      break;
    case 'job_application':
      actionText = totalCount > 1 ? `sent ${totalCount} job applications` : 'applied to your job';
      previewText = latestPreview;
      break;
    case 'application_status':
    case 'application_update':
      actionText = latestNotification.title;
      previewText = latestPreview;
      break;
    case 'skill_interest':
      actionText =
        totalCount > 1
          ? `showed interest in ${totalCount} of your offerings`
          : 'is interested in your service';
      previewText = latestPreview;
      break;
    case 'job_invitation':
      actionText = totalCount > 1 ? `sent ${totalCount} job invitations` : 'invited you to a job';
      previewText = latestPreview;
      break;
    case 'emergency_broadcast':
      actionText = 'needs emergency help nearby';
      previewText = latestPreview;
      break;
    case 'invitation_response':
      actionText =
        latestNotification.metadata.invitationStatus === 'accepted'
          ? 'accepted your invitation'
          : 'declined your invitation';
      previewText = latestPreview;
      break;
    case 'worker_interest':
      actionText = 'showed interest';
      previewText = latestPreview;
      break;
  }

  return {
    id: latestNotification.id,
    key: notificationGroupKey(latestNotification),
    type: latestNotification.type,
    actorName,
    actorId: latestNotification.metadata.senderId,
    actorPhotoURL,
    actionText,
    previewText,
    latestNotification,
    notifications,
    createdAt: new Date(latestNotification.createdAt),
    totalCount,
    unreadCount,
    isRead: unreadCount === 0,
  };
}

export function NotificationsProvider({
  userId,
  children,
}: {
  userId: string | null | undefined;
  children: React.ReactNode;
}) {
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [senderPhotos, setSenderPhotos] = useState<Record<string, string | null>>({});
  const senderPhotosRef = useRef(senderPhotos);
  senderPhotosRef.current = senderPhotos;

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    const unsubscribe = subscribeToNotifications(userId, (list) => {
      setNotifications(list);
    });

    return unsubscribe;
  }, [userId]);

  useEffect(() => {
    const handleOpen = () => setDrawerOpen(true);
    window.addEventListener('open-notifications', handleOpen);
    return () => window.removeEventListener('open-notifications', handleOpen);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadMissing = async () => {
      const senderIds = Array.from(
        new Set(
          notifications
            .map((notification) => notification.metadata.senderId)
            .filter((senderId): senderId is string => Boolean(senderId)),
        ),
      );
      if (senderIds.length === 0) return;

      const missing = senderIds.filter((id) => !(id in senderPhotosRef.current));
      if (missing.length === 0) return;

      const entries = await Promise.all(
        missing.map(async (senderId) => {
          try {
            const profile = await getUserProfile(senderId);
            return [senderId, profile?.photoURL || null] as const;
          } catch {
            return [senderId, null] as const;
          }
        }),
      );

      if (cancelled) return;
      setSenderPhotos((current) => {
        let changed = false;
        const next = { ...current };
        for (const [id, photo] of entries) {
          if (!(id in next)) {
            next[id] = photo;
            changed = true;
          }
        }
        return changed ? next : current;
      });
    };

    void loadMissing();

    return () => {
      cancelled = true;
    };
  }, [notifications]);

  const groupedNotifications = useMemo(() => {
    const groups = new Map<string, InAppNotification[]>();

    notifications.forEach((notification) => {
      const key = notificationGroupKey(notification);
      const current = groups.get(key) ?? [];
      current.push(notification);
      groups.set(key, current);
    });

    return Array.from(groups.values())
      .map((group) => {
        const ordered = [...group].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        const latest = ordered[0];
        const actorId = latest.metadata.senderId;
        return buildGroupedPresentation(
          latest,
          ordered,
          actorId ? senderPhotos[actorId] ?? undefined : undefined,
        );
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [notifications, senderPhotos]);

  const value = useMemo<NotificationsContextValue>(
    () => ({
      notifications,
      groupedNotifications,
      unreadCount: groupedNotifications.filter((group) => !group.isRead).length,
      drawerOpen,
      setDrawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    }),
    [drawerOpen, groupedNotifications, notifications],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}
