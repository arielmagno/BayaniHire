/**
 * PortfolioShareChatCard — in-chat portfolio share bubble (Kapít).
 */

import { ImageIcon } from 'lucide-react';
import React from 'react';
import { cn } from '../../lib/utils';

interface PortfolioShareChatCardProps {
  title: string;
  description?: string;
  skills?: string[];
  imageUrl?: string;
  isMine: boolean;
  className?: string;
}

export const PortfolioShareChatCard: React.FC<PortfolioShareChatCardProps> = ({
  title,
  description,
  skills,
  imageUrl,
  isMine,
  className,
}) => {
  return (
    <div
      className={cn(
        'w-full min-w-[200px] overflow-hidden rounded-[20px] border bg-wh shadow-sm',
        isMine ? 'border-d30' : 'border-line',
        className,
      )}
    >
      {imageUrl ? (
        <img src={imageUrl} alt="" className="h-40 w-full object-cover" />
      ) : (
        <div className="flex h-24 items-center justify-center bg-d5">
          <ImageIcon className="h-8 w-8 text-d60/50" aria-hidden />
        </div>
      )}
      <div className="p-3.5">
        <p className="font-body text-[11px] font-bold uppercase tracking-wide text-d60">
          Portfolio
        </p>
        <p className="mt-1 font-brand text-base font-extrabold tracking-tight text-i0">{title}</p>
        {description ? (
          <p className="mt-1.5 font-body text-sm leading-relaxed text-i2 whitespace-pre-wrap">
            {description}
          </p>
        ) : null}
        {skills && skills.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <span
                key={s}
                className="rounded-full bg-d5 px-2.5 py-1 font-body text-[11px] font-semibold text-d70"
              >
                {s}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};
