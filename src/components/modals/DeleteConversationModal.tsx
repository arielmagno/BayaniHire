/**
 * Branded confirm for hiding a conversation from Messages.
 * Replaces native window.confirm — destructive uses neg, cancel is ghost.
 */

import { Trash2 } from 'lucide-react';
import type { FC } from 'react';
import { Button } from '../ui/Button';
import { LogoBadge } from '../ui/Logo';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/radix-primitives';

interface DeleteConversationModalProps {
  isOpen: boolean;
  otherUserName?: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const DeleteConversationModal: FC<DeleteConversationModalProps> = ({
  isOpen,
  otherUserName,
  onConfirm,
  onClose,
}) => {
  const name = otherUserName?.trim() || 'this chat';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-presence="focused" showClose>
        <DialogHeader className="flex items-center gap-3 bg-bg px-6 py-5">
          <LogoBadge size={28} />
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neg-bg text-neg"
              aria-hidden
            >
              <Trash2 className="h-5 w-5" />
            </span>
            <DialogTitle className="font-brand text-lg font-bold text-i0">
              Delete conversation?
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="bg-wh px-6 py-5">
          <p className="font-body text-[15px] leading-relaxed text-i1">
            Hide your chat with{' '}
            <span className="font-semibold text-i0">{name}</span> from Messages? You can still
            rematch later — this only removes it from your list.
          </p>
        </div>

        <DialogFooter className="gap-2 bg-wh">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            className="flex-1"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
