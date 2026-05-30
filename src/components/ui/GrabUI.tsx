/**
 * GrabUI.tsx
 * Grab-style UI component library for BayaniHire
 * Preserves BayaniHire branding while adopting Grab's familiar UX patterns
 */

import { ArrowLeft, LucideIcon } from 'lucide-react';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

/* ═══ TYPES ═════════════════════════════════════════════════════ */
interface BottomSheetProps {
  snaps?: number[];
  snapIdx: number;
  onSnap: (idx: number) => void;
  header?: ReactNode;
  children: ReactNode;
  zIndex?: number;
}

interface GrabTopBarProps {
  onBack?: () => void;
  title: string;
  sub?: string;
  right?: ReactNode;
  dark?: boolean;
}

interface GrabBtnProps {
  label: string;
  sub?: string;
  onClick?: () => void;
  color?: string;
  disabled?: boolean;
  icon?: LucideIcon;
  outline?: boolean;
  className?: string;
}

interface StatsCardProps {
  stats: Array<{ value: ReactNode; label: string; sublabel?: string }>;
  className?: string;
}

interface ChipProps {
  label: string;
  active?: boolean;
  onClick?: () => void;
  icon?: LucideIcon;
  color?: string;
}

interface ServiceIconProps {
  Icon: LucideIcon;
  label: string;
  color: string;
  bg: string;
  active?: boolean;
  onClick?: () => void;
}

/* ═══ BOTTOM SHEET ══════════════════════════════════════════════ */
export function BottomSheet({
  snaps = [130, 430, 750],
  snapIdx,
  onSnap,
  header,
  children,
  zIndex = 20,
}: BottomSheetProps) {
  const [live, setLive] = useState(snaps[snapIdx]);
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);
  const startH = useRef(snaps[snapIdx]);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (!dragging) setLive(snaps[snapIdx]);
  }, [snapIdx, snaps, dragging]);

  const onDown = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      e.stopPropagation();
      draggingRef.current = true;
      setDragging(true);
      startY.current = 'touches' in e ? e.touches[0].clientY : e.clientY;
      startH.current = snaps[snapIdx];
    },
    [snapIdx, snaps],
  );

  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!draggingRef.current) return;
      const y = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const delta = startY.current - y;
      setLive(
        Math.min(Math.max(snaps[0] - 10, startH.current + delta), snaps[snaps.length - 1] + 10),
      );
    };

    const onUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      const nearest = snaps.reduce((p, c) => (Math.abs(c - live) < Math.abs(p - live) ? c : p));
      onSnap(snaps.indexOf(nearest));
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [live, snaps, onSnap]);

  const h = dragging ? live : snaps[snapIdx];

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: h,
        zIndex,
        background: '#FFFFFF',
        borderRadius: '22px 22px 0 0',
        boxShadow: '0 -4px 32px rgba(0,0,0,.13)',
        display: 'flex',
        flexDirection: 'column',
        transition: dragging ? 'none' : 'height .35s cubic-bezier(.25,.46,.45,.94)',
        overflow: 'hidden',
      }}
    >
      {/* Handle */}
      <div
        onMouseDown={onDown}
        onTouchStart={onDown}
        style={{
          padding: '12px 0 6px',
          cursor: 'grab',
          flexShrink: 0,
          touchAction: 'none',
        }}
      >
        <div
          style={{
            width: 38,
            height: 4,
            borderRadius: 99,
            background: '#E2DDD8',
            margin: '0 auto',
          }}
        />
      </div>
      {header && <div style={{ flexShrink: 0 }}>{header}</div>}
      <div
        style={{
          flex: 1,
          overflowY: h > 260 ? 'auto' : 'hidden',
          overflowX: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ═══ TOP BAR ═══════════════════════════════════════════════════ */
export function GrabTopBar({ onBack, title, sub, right, dark = false }: GrabTopBarProps) {
  const tc = dark ? '#fff' : '#1A1209';
  const bg = dark ? 'linear-gradient(180deg,#042E29,#08574D)' : 'transparent';

  return (
    <div
      className={cn(
        'flex items-center gap-3 relative z-10',
        'px-4 pt-[52px] pb-3.5',
        dark && 'text-white',
      )}
      style={{ background: bg }}
    >
      {onBack && (
        <button
          onClick={onBack}
          className={cn(
            'w-[38px] h-[38px] rounded-full flex-shrink-0',
            'flex items-center justify-center cursor-pointer',
            dark ? 'bg-white/15 border border-white/20' : 'bg-white border border-[#E2DDD8]',
          )}
        >
          <ArrowLeft size={18} strokeWidth={2} color={tc} />
        </button>
      )}
      <div className="flex-1">
        <div className="font-brand font-bold text-[19px] leading-tight" style={{ color: tc }}>
          {title}
        </div>
        {sub && (
          <div
            className="font-body text-[12.5px] mt-0.5"
            style={{ color: dark ? 'rgba(255,255,255,.65)' : '#7A6E63' }}
          >
            {sub}
          </div>
        )}
      </div>
      {right}
    </div>
  );
}

/* ═══ ACTION BUTTON ═════════════════════════════════════════════ */
export function GrabBtn({
  label,
  sub,
  onClick,
  color = '#FF5F1F',
  disabled = false,
  icon: Icon,
  outline = false,
  className,
}: GrabBtnProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'w-full px-4 py-[17px] rounded-[14px] cursor-pointer',
        'flex items-center justify-center gap-2',
        'font-brand font-bold text-[17px] transition-all duration-200',
        disabled && 'cursor-not-allowed',
        className,
      )}
      style={{
        background: disabled ? '#B5AFA8' : outline ? 'transparent' : color,
        border: outline ? `2px solid ${color}` : 'none',
        color: outline ? color : '#fff',
        boxShadow: disabled || outline ? 'none' : `0 6px 20px ${color}44`,
      }}
    >
      {Icon && <Icon size={20} strokeWidth={2} color={outline ? color : '#fff'} />}
      {label}
      {sub && <span className="font-body font-normal text-[13px] opacity-85">{sub}</span>}
    </button>
  );
}

/* ═══ STATS CARD ════════════════════════════════════════════════ */
export function StatsCard({ stats, className }: StatsCardProps) {
  return (
    <div
      className={cn('grid gap-[1px] bg-[#E2DDD8] rounded-2xl overflow-hidden', className)}
      style={{
        gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
      }}
    >
      {stats.map(({ value, label, sublabel }, i) => (
        <div key={i} className="bg-white p-3 text-center flex flex-col justify-center min-h-[90px]">
          <div className="font-brand font-extrabold text-2xl text-i0 leading-tight tracking-tight">{value}</div>
          <div className="font-body text-[10px] md:text-xs font-extrabold uppercase tracking-widest text-i2 mt-1.5">
            {label}
          </div>
          {sublabel ? (
            <div className="font-body text-xs text-i3 mt-0.5 leading-snug">{sublabel}</div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/* ═══ CHIP BUTTON ═══════════════════════════════════════════════ */
export function Chip({ label, active = false, onClick, icon: Icon, color = '#12A898' }: ChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex-shrink-0 font-body font-semibold text-[11.5px]',
        'px-3 py-1.5 rounded-full cursor-pointer',
        'border-[1.5px] transition-all duration-150',
      )}
      style={{
        background: active ? color : '#FFFFFF',
        color: active ? '#fff' : '#36291A',
        borderColor: active ? color : '#E2DDD8',
      }}
    >
      {Icon && <Icon size={13} strokeWidth={2.5} className="inline mr-1.5" />}
      {label}
    </button>
  );
}

/* ═══ SERVICE ICON ══════════════════════════════════════════════ */
export function ServiceIcon({ Icon, label, color, bg, active = false, onClick }: ServiceIconProps) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1.5 bg-transparent border-none cursor-pointer p-1.5"
    >
      <div
        className={cn(
          'w-[54px] h-[54px] rounded-[18px]',
          'flex items-center justify-center transition-all duration-200',
          active && 'border-2',
        )}
        style={{
          background: active ? color : bg,
          borderColor: active ? color : 'transparent',
          boxShadow: active ? `0 4px 14px ${color}44` : `0 2px 8px ${color}22`,
        }}
      >
        <Icon size={24} strokeWidth={2} color={active ? '#fff' : color} />
      </div>
      <span
        className="font-body font-semibold text-[10.5px] text-center leading-tight"
        style={{ color: active ? color : '#36291A' }}
      >
        {label}
      </span>
    </button>
  );
}

/* ═══ FLOATING SEARCH ═══════════════════════════════════════════ */
export function FloatingSearch({
  placeholder = 'What service do you need?',
  location = 'Colon St',
  onSearch,
  onLocationClick,
}: {
  placeholder?: string;
  location?: string;
  onSearch?: () => void;
  onLocationClick?: () => void;
}) {
  return (
    <div
      className={cn(
        'mt-3.5 bg-white rounded-[14px]',
        'px-4 py-3 flex items-center gap-2.5',
        'shadow-[0_4px_24px_rgba(0,0,0,.18)]',
      )}
      onClick={onSearch}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#12A898" strokeWidth="2">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
      <span className="font-body text-[14px] text-[#B5AFA8] flex-1">{placeholder}</span>
      <div className="w-[1px] h-5 bg-[#E2DDD8]" />
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF5F1F" strokeWidth="2">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onLocationClick?.();
        }}
        className="font-body text-[13px] text-[#36291A] font-medium"
      >
        {location}
      </button>
    </div>
  );
}

/* ═══ WORKER CARD ═══════════════════════════════════════════════ */
export function WorkerCard({
  name,
  skill,
  rating,
  distance,
  hourlyRate,
  verified,
  available,
  initials,
  accentColor,
  onLike,
  onPass,
  onClick,
}: {
  name: string;
  skill: string;
  rating: number;
  distance: string;
  hourlyRate: number;
  verified?: number;
  available?: boolean;
  initials: string;
  accentColor: string;
  onLike?: () => void;
  onPass?: () => void;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full bg-white border border-[#E2DDD8] rounded-[18px]',
        'p-4 mb-2.5 flex gap-3.5 cursor-pointer text-left',
        'shadow-[0_2px_12px_rgba(0,0,0,.06)] hover:shadow-[0_4px_16px_rgba(0,0,0,.09)]',
        'transition-shadow duration-200',
      )}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div
          className="w-[58px] h-[58px] rounded-full flex items-center justify-center font-brand font-bold text-[20px] text-white"
          style={{
            background: `linear-gradient(145deg,${accentColor}99,${accentColor})`,
          }}
        >
          {initials}
        </div>
        {available && (
          <div
            className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-[2.5px] border-white"
            style={{ background: '#16A057' }}
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start">
          <div className="font-brand font-bold text-[15px] text-[#1A1209]">{name}</div>
          {verified && verified > 0 && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-semibold text-white"
              style={{ background: '#12A898' }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              {verified === 1 && 'Verified'}
              {verified === 2 && 'ID Verified'}
              {verified === 3 && 'Certified'}
              {verified === 4 && 'Fully Verified'}
            </span>
          )}
        </div>

        <div className="font-body font-medium text-[12.5px] text-[#12A898] mt-0.5">{skill}</div>

        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <svg
                key={i}
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill={i <= Math.round(rating) ? '#F0A500' : 'none'}
                stroke={i <= Math.round(rating) ? '#F0A500' : '#B5AFA8'}
                strokeWidth="1.5"
              >
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            ))}
            <span className="font-body font-semibold text-[12px] text-[#1A1209] ml-0.5">
              {rating}
            </span>
          </div>
          <span className="text-[#B5AFA8] text-[10px]">·</span>
          <div className="flex items-center gap-1">
            <svg
              width="11"
              height="11"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#7A6E63"
              strokeWidth="2"
            >
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span className="font-body text-[11.5px] text-[#7A6E63]">{distance}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className="font-brand font-bold text-[15px] text-[#1A1209]">
            ₱{hourlyRate.toLocaleString()}
            <span className="font-body font-normal text-[12px] text-[#7A6E63]">/hr</span>
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPass?.();
              }}
              className="w-[34px] h-[34px] rounded-full bg-[#FCECEA] border-[1.5px] border-[#D9302544] flex items-center justify-center"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#D93025"
                strokeWidth="2.5"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onLike?.();
              }}
              className="w-[34px] h-[34px] rounded-full bg-[#EBF9F7] border-[1.5px] border-[#12A89844] flex items-center justify-center"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#12A898"
                strokeWidth="2"
              >
                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </button>
  );
}
