import React, { useState } from 'react';
import { ArrowLeft, MapPin, Users, Trash2, Edit2 } from 'lucide-react';
import type { SkillOffering } from '../../types/matching';
import { formatSkillOfferingRate } from '../../lib/skillOfferingFormat';
import { useSuccessToast, useErrorToast } from '../ui';
import { LogoBadge } from '../ui/Logo';
import { ConfirmDialog } from '../modals/ConfirmDialog';

interface ServiceOfferingDetailScreenProps {
  offering: SkillOffering;
  interestCount: number;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onOpenInterestInbox?: () => void;
}

export const ServiceOfferingDetailScreen: React.FC<ServiceOfferingDetailScreenProps> = ({
  offering,
  interestCount,
  onBack,
  onEdit,
  onDelete,
  onOpenInterestInbox,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const performDelete = async () => {
    setDeleting(true);
    try {
      await onDelete();
      successToast('Service deleted', 'Your list has been updated.');
    } catch (e) {
      errorToast('Delete failed', e instanceof Error ? e.message : 'Please try again later.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div data-presence="focused" className="flex min-h-screen flex-col bg-bg font-body">
      {/* Sleek full-width header */}
      <div className="sticky top-0 z-50 flex items-center gap-3 border-b border-line/60 bg-wh px-4 py-3.5 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-wh text-i1 transition-all hover:bg-d5 active:scale-95 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <LogoBadge size={28} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-brand text-lg font-black text-i0 leading-none">
            Service Details
          </h2>
          <p className="truncate font-body text-xs text-i3 mt-1 font-semibold">
            Manage your offered service
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
        {/* Detail Card Container */}
        <div className="divide-y divide-line/60 overflow-hidden rounded-[28px] border border-line bg-wh shadow-sm">
          {/* Header section (Service Title & Rate) */}
          <div className="p-6 bg-wh space-y-4">
            <span className="inline-block rounded-full bg-d10 border border-d30/30 px-3 py-1 font-brand text-[10px] font-black uppercase tracking-wider text-d70">
              Offered Service Summary
            </span>
            <h3 className="font-brand font-black text-2xl text-i0 leading-snug break-words">
              {offering.title}
            </h3>
            
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="font-brand text-xl font-extrabold text-g50 bg-g10 border border-g30/10 px-3 py-1 rounded-xl shadow-sm">
                {formatSkillOfferingRate(offering)}
              </span>
              <button
                type="button"
                onClick={onOpenInterestInbox}
                disabled={interestCount === 0 || !onOpenInterestInbox}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-d10 bg-d5 px-3.5 py-1.5 font-body text-xs font-extrabold text-d60 shadow-sm transition-all hover:bg-d10 active:scale-95 disabled:pointer-events-none disabled:border-line disabled:bg-bg disabled:text-i3"
              >
                <Users className="size-3.5 text-d60" />
                <span>{interestCount} client{interestCount === 1 ? '' : 's'} interested</span>
              </button>
            </div>
          </div>

          {/* Description section */}
          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <span className="font-brand text-[11px] font-black uppercase tracking-wider text-i3 block">
                Service Description
              </span>
              <p className="text-base text-i1 font-body leading-relaxed whitespace-pre-wrap">
                {offering.description || 'No description provided.'}
              </p>
            </div>

            {offering.skills && offering.skills.length > 0 && (
              <div className="space-y-2.5">
                <span className="font-brand text-[11px] font-black uppercase tracking-wider text-i3 block">
                  Related Skills
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {offering.skills.map((s) => (
                    <span
                      key={s}
                      className="px-3 py-1.5 rounded-full bg-d5 text-d70 text-xs font-bold border border-d30/20 shadow-sm"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {offering.serviceArea?.trim() && (
              <div className="space-y-2 pt-1">
                <span className="font-brand text-[11px] font-black uppercase tracking-wider text-i3 block">
                  Service Area
                </span>
                <p className="text-base text-i0 font-body font-bold flex items-center gap-2">
                  <MapPin className="size-4.5 text-d60 shrink-0" />
                  <span>{offering.serviceArea.trim()}</span>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons Section */}
        <div className="space-y-3 pt-3">
          <button
            type="button"
            onClick={onEdit}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-d60 bg-wh font-body text-base font-bold text-d60 hover:bg-d5 hover:border-d70 active:scale-98 transition-all shadow-sm cursor-pointer"
          >
            <Edit2 className="size-4 shrink-0" />
            Edit Service
          </button>
          
          <button
            type="button"
            disabled={deleting}
            onClick={() => setConfirmOpen(true)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-neg/30 bg-neg-bg font-body text-base font-bold text-neg hover:opacity-90 disabled:opacity-50 active:scale-98 transition-all shadow-sm cursor-pointer"
          >
            <Trash2 className="size-4 shrink-0" />
            {deleting ? 'Deleting...' : 'Delete Service'}
          </button>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete service?"
        description="This removes the offering and any client interests in it. This can't be undone."
        confirmLabel="Delete"
        cancelLabel="Keep"
        tone="danger"
        icon={<Trash2 className="h-5 w-5" />}
        onConfirm={performDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
};
