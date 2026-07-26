/**
 * GrabUI.tsx — marketplace interaction primitives (July 2026 Kapít tokens).
 * Prefer Button / BrandScreenHeader / Card for new work; these helpers remain
 * for existing screens until migrated.
 */

import { ArrowLeft, Heart, LucideIcon, MapPin, Search, ShieldCheck, Star, X } from 'lucide-react';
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
        background: 'var(--color-wh)',
        borderRadius: '28px 28px 0 0',
        boxShadow: 'var(--shadow-card)',
        display: 'flex',
        flexDirection: 'column',
        transition: dragging ? 'none' : 'height var(--dur-sheet) var(--ease-brand)',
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
            background: 'var(--color-line)',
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
  const tc = dark ? 'var(--color-wh)' : 'var(--color-i0)';
  const bg = dark ? 'var(--color-d90)' : 'transparent';

  return (
    <div
      className={cn(
        'flex items-center gap-3 relative z-10',
        'px-4 pt-[52px] pb-3.5',
        dark && 'text-wh',
      )}
      style={{ background: bg }}
    >
      {onBack && (
        <button
          onClick={onBack}
          aria-label="Bumalik"
          className={cn(
            'w-11 h-11 rounded-full flex-shrink-0',
            'flex items-center justify-center cursor-pointer',
            'transition-transform duration-150 active:scale-[0.97]',
            'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
            dark ? 'bg-wh/15 border border-wh/20' : 'bg-wh border border-line',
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
            style={{ color: dark ? 'var(--presence-ink-muted)' : 'var(--color-i2)' }}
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
  color = 'var(--color-a50)',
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
        'w-full min-h-14 px-4 py-4 rounded-2xl cursor-pointer border-2',
        'flex items-center justify-center gap-2',
        'font-brand font-bold text-[17px] transition-all duration-150',
        'active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
        disabled && 'cursor-not-allowed',
        className,
      )}
      style={{
        background: disabled ? 'var(--color-i3)' : outline ? 'transparent' : color,
        borderColor: disabled ? 'var(--color-i3)' : outline ? color : color,
        color: outline ? color : 'var(--color-wh)',
        boxShadow: disabled || outline ? 'none' : 'var(--shadow-apoy)',
      }}
    >
      {Icon && <Icon size={20} strokeWidth={2} color={outline ? color : 'var(--color-wh)'} />}
      {label}
      {sub && <span className="font-body font-normal text-[13px] opacity-85">{sub}</span>}
    </button>
  );
}

/* ═══ STATS CARD ════════════════════════════════════════════════ */
export function StatsCard({ stats, className }: StatsCardProps) {
  return (
    <div
      className={cn('grid gap-[1px] bg-line rounded-2xl overflow-hidden', className)}
      style={{
        gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
      }}
    >
      {stats.map(({ value, label, sublabel }, i) => (
        <div key={i} className="bg-wh p-3 text-center flex flex-col justify-center min-h-[90px]">
          <div className="font-brand font-extrabold text-2xl text-i0 leading-tight tracking-tight">{value}</div>
          <div className="font-body text-xs md:text-xs font-extrabold uppercase tracking-widest text-i2 mt-1.5">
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
export function Chip({
  label,
  active = false,
  onClick,
  icon: Icon,
  color = 'var(--color-d60)',
}: ChipProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex-shrink-0 font-body font-semibold text-[11.5px]',
        'min-h-11 px-3 py-1.5 rounded-full cursor-pointer',
        'border-2 transition-all duration-150 active:scale-[0.97]',
        'focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
      )}
      style={{
        background: active ? color : 'var(--color-wh)',
        color: active ? 'var(--color-wh)' : 'var(--color-i1)',
        borderColor: active ? color : 'var(--color-line)',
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
        <Icon size={24} strokeWidth={2} color={active ? 'var(--color-wh)' : color} />
      </div>
      <span
        className="font-body font-semibold text-[10.5px] text-center leading-tight"
        style={{ color: active ? color : 'var(--color-i1)' }}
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
        'mt-3.5 bg-wh rounded-2xl border border-line',
        'px-4 py-3 flex items-center gap-2.5',
        'premium-shadow',
      )}
      onClick={onSearch}
    >
      <Search size={18} className="text-d60" aria-hidden />
      <span className="font-body text-[14px] text-i3 flex-1">{placeholder}</span>
      <div className="w-[1px] h-5 bg-line" />
      <MapPin size={16} className="text-a50" aria-hidden />
      <button
        onClick={(e) => {
          e.stopPropagation();
          onLocationClick?.();
        }}
        className="font-body text-[13px] text-i1 font-medium"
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
        'w-full bg-wh border border-line rounded-[28px]',
        'p-4 mb-2.5 flex gap-3.5 cursor-pointer text-left',
        'shadow-sm hover:premium-shadow',
        'transition-shadow duration-200',
      )}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div
          className="w-[58px] h-[58px] rounded-full flex items-center justify-center font-brand font-bold text-[20px] text-wh"
          style={{
            background:
              accentColor ||
              'linear-gradient(145deg, color-mix(in srgb, var(--color-d60) 60%, transparent), var(--color-d60))',
          }}
        >
          {initials}
        </div>
        {available && (
          <div
            className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-[2.5px] border-wh bg-pos"
          />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start">
          <div className="font-brand font-bold text-[15px] text-i0">{name}</div>
          {verified && verified > 0 && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-semibold text-wh bg-d60"
            >
              <ShieldCheck size={10} strokeWidth={2.5} aria-hidden />
              {verified === 1 && 'Verified'}
              {verified === 2 && 'ID Verified'}
              {verified === 3 && 'Certified'}
              {verified === 4 && 'Fully Verified'}
            </span>
          )}
        </div>

        <div className="font-body font-medium text-[12.5px] text-d60 mt-0.5">{skill}</div>

        <div className="flex items-center gap-2 mt-1.5">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                size={11}
                className={i <= Math.round(rating) ? 'fill-g50 text-g50' : 'text-i3'}
                strokeWidth={1.5}
                aria-hidden
              />
            ))}
            <span className="font-body font-semibold text-[12px] text-i0 ml-0.5">
              {rating}
            </span>
          </div>
          <span className="text-i3 text-xs">·</span>
          <div className="flex items-center gap-1">
            <MapPin size={11} className="text-i2" strokeWidth={2} aria-hidden />
            <span className="font-body text-[11.5px] text-i2">{distance}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className="font-brand font-bold text-[15px] text-i0">
            ₱{hourlyRate.toLocaleString()}
            <span className="font-body font-normal text-[12px] text-i2">/hr</span>
          </span>
          <div className="flex gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPass?.();
              }}
              aria-label="Pass"
              className="w-11 h-11 rounded-full bg-neg-bg border-[1.5px] border-neg/25 flex items-center justify-center"
            >
              <X size={16} className="text-neg" strokeWidth={2.5} aria-hidden />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onLike?.();
              }}
              aria-label="Like"
              className="w-11 h-11 rounded-full bg-d5 border-[1.5px] border-d60/25 flex items-center justify-center"
            >
              <Heart size={16} className="text-d60" strokeWidth={2} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </button>
  );
}
