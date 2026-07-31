/**
 * Generic branded confirm dialog — replaces native window.confirm().
 * Destructive actions use the `danger` tone; cancel is always a ghost button.
 */

import { AlertTriangle } from 'lucide-react';
import type { FC, ReactNode } from 'react';
import { Button } from '../ui/Button';
import { LogoBadge } from '../ui/Logo';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/radix-primitives';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'default';
  icon?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDialog: FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  icon,
  onConfirm,
  onClose,
}) => {
  const isDanger = tone === 'danger';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-presence="focused" showClose>
        <DialogHeader className="flex items-center gap-3 bg-bg px-6 py-5">
          <LogoBadge size={28} />
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={
                isDanger
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neg-bg text-neg'
                  : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-d5 text-d70'
              }
              aria-hidden
            >
              {icon ?? <AlertTriangle className="h-5 w-5" />}
            </span>
            <DialogTitle className="font-brand text-lg font-bold text-i0">{title}</DialogTitle>
          </div>
        </DialogHeader>

        <div className="bg-wh px-6 py-5">
          <p className="font-body text-[15px] leading-relaxed text-i1">{description}</p>
        </div>

        <DialogFooter className="gap-2 bg-wh">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={isDanger ? 'danger' : 'primary'}
            className="flex-1"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmDialog;
