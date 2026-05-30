import type { SkillOffering } from '../types/matching';
import { formatPHP } from './utils';

export function formatSkillOfferingRate(o: SkillOffering): string {
  if (o.rateType === 'negotiable') return 'Negotiable';
  const lo = o.rateMin ?? 0;
  const hi = o.rateMax ?? o.rateMin ?? 0;
  const label = (n: number, period: 'hr' | 'day' | 'project') => formatPHP(n, period);
  
  let rateStr = '';
  if (o.rateType === 'hourly') {
    if (hi > 0 && hi !== lo) {
      rateStr = `${label(lo, 'hr')} – ${label(hi, 'hr')}`;
    } else {
      rateStr = label(lo || hi, 'hr');
    }
  } else if (o.rateType === 'daily') {
    if (hi > 0 && hi !== lo) {
      rateStr = `${label(lo, 'day')} – ${label(hi, 'day')}`;
    } else {
      rateStr = label(lo || hi, 'day');
    }
  } else {
    rateStr = label(lo || hi, 'project');
  }

  if (o.isNegotiable) {
    return `${rateStr} (Negotiable)`;
  }
  return rateStr;
}
