import type { SkillOffering } from '../types/matching';
import { formatPHP } from './utils';

export function formatSkillOfferingRate(o: SkillOffering): string {
  if (o.rateType === 'negotiable') return 'Marepaso';
  const lo = o.rateMin ?? 0;
  const hi = o.rateMax ?? o.rateMin ?? 0;
  const label = (n: number, period: 'hr' | 'day' | 'project') => formatPHP(n, period);
  if (o.rateType === 'hourly') {
    if (hi > 0 && hi !== lo) return `${label(lo, 'hr')} – ${label(hi, 'hr')}`;
    return label(lo || hi, 'hr');
  }
  if (o.rateType === 'daily') {
    if (hi > 0 && hi !== lo) return `${label(lo, 'day')} – ${label(hi, 'day')}`;
    return label(lo || hi, 'day');
  }
  return label(lo || hi, 'project');
}
