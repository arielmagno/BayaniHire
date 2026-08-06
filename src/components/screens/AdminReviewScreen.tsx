/**
 * AdminReviewScreen — in-app admin queue (P0-5 / P0-6).
 *
 * Two tabs:
 *   • Verifications — pending ID submissions; admin can View ID (storage read is
 *     admin-gated), Approve (server-authoritative tier grant) or Reject.
 *   • Reports — open reports incl. payment disputes; Resolve / Dismiss.
 *
 * Gated in the UI by `admins/{uid}` membership; firestore.rules enforce it too,
 * so a non-admin who reaches the route can't perform any action.
 */

import { motion } from 'framer-motion';
import { AlertTriangle, Check, ExternalLink, ShieldCheck, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { fadeUp } from '../../lib/motion';
import { cn } from '../../lib/utils';
import {
  approveVerification,
  getPendingReports,
  getPendingVerifications,
  isAdminUser,
  rejectVerification,
  setReportStatus,
  type AdminReport,
  type PendingVerification,
} from '../../lib/adminAPI';
import { Avatar, Button, ScreenSkeleton, useErrorToast, useSuccessToast } from '../ui';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';

interface AdminReviewScreenProps {
  currentUserId?: string | null;
  onBack: () => void;
}

type Tab = 'verifications' | 'reports';

export const AdminReviewScreen: React.FC<AdminReviewScreenProps> = ({
  currentUserId,
  onBack,
}) => {
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('verifications');
  const [verifications, setVerifications] = useState<PendingVerification[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [v, r] = await Promise.all([getPendingVerifications(), getPendingReports()]);
      setVerifications(v);
      setReports(r);
    } catch (err) {
      console.error('admin load failed', err);
      errorToast('Could not load queue', 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, [errorToast]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ok = await isAdminUser(currentUserId);
      if (!alive) return;
      setAuthorized(ok);
      if (ok) void load();
    })();
    return () => {
      alive = false;
    };
  }, [currentUserId, load]);

  // ── Gating states ──
  if (authorized === null) {
    return <ScreenSkeleton variant="generic" />;
  }

  if (!authorized) {
    return (
      <div className="flex h-screen flex-col bg-bg font-body">
        <BrandScreenHeader subtitle="Admin" onBack={onBack} />
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-neg-bg text-neg">
            <AlertTriangle className="h-6 w-6" aria-hidden />
          </div>
          <p className="font-brand text-lg font-bold text-i0">Not authorized</p>
          <p className="mt-1 font-body text-sm text-i2">
            This area is for HireHero admins only.
          </p>
          <Button variant="secondary" size="md" className="mt-5" onClick={onBack}>
            Go back
          </Button>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: 'verifications', label: 'Verifications', count: verifications.length },
    { id: 'reports', label: 'Reports', count: reports.length },
  ];

  const handleApprove = async (uid: string) => {
    setBusyId(uid);
    try {
      await approveVerification(uid, 2);
      setVerifications((prev) => prev.filter((v) => v.uid !== uid));
      successToast('Verified', 'User approved (tier 2).');
    } catch (err) {
      console.error(err);
      errorToast('Approve failed', 'Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (uid: string) => {
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      errorToast('Add a reason', 'Tell the user why so they can resubmit.');
      return;
    }
    setBusyId(uid);
    try {
      await rejectVerification(uid, reason);
      setVerifications((prev) => prev.filter((v) => v.uid !== uid));
      setRejecting(null);
      setRejectReason('');
      successToast('Rejected', 'The user was notified with your reason.');
    } catch (err) {
      console.error(err);
      errorToast('Reject failed', 'Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReport = async (
    id: string,
    status: 'resolved' | 'dismissed',
  ) => {
    setBusyId(id);
    try {
      await setReportStatus(id, status);
      setReports((prev) => prev.filter((r) => r.id !== id));
      successToast(status === 'resolved' ? 'Resolved' : 'Dismissed');
    } catch (err) {
      console.error(err);
      errorToast('Update failed', 'Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  const rows = tab === 'verifications' ? verifications : reports;

  return (
    <div className="flex h-screen flex-col bg-bg font-body">
      <BrandScreenHeader subtitle="Admin review" onBack={onBack} />

      {/* Segmented tabs */}
      <div className="px-4 pt-3">
        <div className="flex gap-1 rounded-2xl bg-d5 p-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-pressed={active}
                className={cn(
                  'flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 font-body text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-d60',
                  active ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:text-i0',
                )}
              >
                {t.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[11px] font-extrabold',
                    active ? 'bg-a10 text-a60' : 'bg-line/60 text-i2',
                  )}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="flex-1 overflow-y-auto px-4 pt-3"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        {loading ? (
          <ScreenSkeleton variant="generic" />
        ) : rows.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-pos-bg text-pos">
              <Check className="h-6 w-6" aria-hidden />
            </div>
            <p className="font-brand text-base font-bold text-i0">All clear</p>
            <p className="mt-1 font-body text-sm text-i2">
              {tab === 'verifications'
                ? 'No pending ID verifications.'
                : 'No open reports or disputes.'}
            </p>
          </div>
        ) : tab === 'verifications' ? (
          <ul className="space-y-2.5">
            {verifications.map((v) => (
              <motion.li
                key={v.uid}
                variants={fadeUp}
                initial="hidden"
                animate="show"
                className="rounded-[24px] border border-line bg-wh p-4 shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <Avatar src={v.photoURL} name={v.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-brand text-[15px] font-bold text-i0">{v.name}</p>
                    <p className="font-body text-xs text-i2">
                      {v.submittedAt
                        ? `Submitted ${v.submittedAt.toLocaleDateString()}`
                        : 'Submitted recently'}
                    </p>
                  </div>
                  {v.idImageURL ? (
                    <a
                      href={v.idImageURL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-9 items-center gap-1.5 rounded-xl border border-line bg-bg px-3 font-body text-xs font-bold text-d60 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      View ID
                    </a>
                  ) : (
                    <span className="font-body text-xs text-i3">No ID image</span>
                  )}
                </div>

                {rejecting === v.uid ? (
                  <div className="mt-3 space-y-2">
                    <textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={2}
                      placeholder="Reason (the user sees this so they can resubmit)"
                      className="w-full rounded-xl border border-line bg-wh px-3 py-2 font-body text-sm text-i0 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60/20"
                    />
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setRejecting(null);
                          setRejectReason('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        fullWidth
                        loading={busyId === v.uid}
                        onClick={() => void handleReject(v.uid)}
                      >
                        Confirm reject
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      icon={<X className="h-4 w-4" />}
                      onClick={() => {
                        setRejecting(v.uid);
                        setRejectReason('');
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      loading={busyId === v.uid}
                      icon={<ShieldCheck className="h-4 w-4" />}
                      onClick={() => void handleApprove(v.uid)}
                    >
                      Approve
                    </Button>
                  </div>
                )}
              </motion.li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-2.5">
            {reports.map((r) => {
              const isDispute = r.description.startsWith('[Payment dispute]');
              return (
                <motion.li
                  key={r.id}
                  variants={fadeUp}
                  initial="hidden"
                  animate="show"
                  className="rounded-[24px] border border-line bg-wh p-4 shadow-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 font-body text-[11px] font-bold uppercase tracking-wide',
                        isDispute ? 'bg-a10 text-a60' : 'bg-neg-bg text-neg',
                      )}
                    >
                      {isDispute ? 'Payment dispute' : r.reason.replace(/-/g, ' ')}
                    </span>
                    {r.timestamp ? (
                      <span className="font-body text-xs text-i3">
                        {r.timestamp.toLocaleDateString()}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 font-body text-sm leading-snug text-i0">{r.description}</p>
                  <p className="mt-1.5 font-body text-[11px] text-i3">
                    From {r.reporterId.slice(0, 6)}… · about {r.reportedUserId.slice(0, 6)}…
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth
                      loading={busyId === r.id}
                      onClick={() => void handleReport(r.id, 'dismissed')}
                    >
                      Dismiss
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      fullWidth
                      loading={busyId === r.id}
                      icon={<Check className="h-4 w-4" />}
                      onClick={() => void handleReport(r.id, 'resolved')}
                    >
                      Resolve
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AdminReviewScreen;
