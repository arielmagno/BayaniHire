/**
 * LegalTermsPanel — HireHero Terms of Use & liability disclosures (PH-oriented).
 * Shared by Settings → Legal and Auth signup acceptance.
 */

import { Scale, ShieldAlert } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';
import type { TranslationKey } from '../../locales/translations';

const SECTIONS: Array<{
  title: TranslationKey;
  body?: TranslationKey;
  bullets?: TranslationKey[];
  tone?: 'default' | 'emphasis';
}> = [
  { title: 'settings.legalRoleTitle', body: 'settings.legalRoleBody' },
  { title: 'settings.legalFeesTitle', body: 'settings.legalFeesBody' },
  { title: 'settings.legalChangesTitle', body: 'settings.legalChangesBody' },
  {
    title: 'settings.legalLiabilityTitle',
    body: 'settings.legalLiabilityBody',
    tone: 'emphasis',
  },
  {
    title: 'settings.legalWaiverTitle',
    body: 'settings.legalWaiverBody',
    bullets: [
      'settings.legalWaiver1',
      'settings.legalWaiver2',
      'settings.legalWaiver3',
      'settings.legalWaiver4',
    ],
    tone: 'emphasis',
  },
  {
    title: 'settings.legalDisputesTitle',
    bullets: [
      'settings.legalDisputes1',
      'settings.legalDisputes2',
      'settings.legalDisputes3',
      'settings.legalDisputes4',
    ],
  },
  {
    title: 'settings.legalIndemnityTitle',
    body: 'settings.legalIndemnityBody',
  },
  {
    title: 'settings.legalGoverningTitle',
    body: 'settings.legalGoverningBody',
  },
  {
    title: 'settings.legalRecordsTitle',
    body: 'settings.legalRecordsBody',
    bullets: [
      'settings.legalRecords1',
      'settings.legalRecords2',
      'settings.legalRecords3',
    ],
  },
  { title: 'settings.legalPrivacyTitle', body: 'settings.legalPrivacyBody' },
];

export interface LegalTermsPanelProps {
  /** Compact mode for signup sheet */
  compact?: boolean;
  className?: string;
}

export const LegalTermsPanel: React.FC<LegalTermsPanelProps> = ({
  compact = false,
  className = '',
}) => {
  const { t } = useTranslation();
  const sections = compact
    ? SECTIONS.filter((s) =>
        [
          'settings.legalRoleTitle',
          'settings.legalFeesTitle',
          'settings.legalChangesTitle',
          'settings.legalLiabilityTitle',
          'settings.legalWaiverTitle',
          'settings.legalGoverningTitle',
        ].includes(s.title),
      )
    : SECTIONS;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="rounded-[20px] border-2 border-d30/40 bg-d5/50 px-4 py-3.5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-d60 text-wh">
            <Scale className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-brand text-[15px] font-extrabold text-d90">
              {t('settings.legalBannerTitle')}
            </p>
            <p className="mt-1 font-body text-sm leading-relaxed text-i1">
              {t('settings.legalBannerBody')}
            </p>
          </div>
        </div>
      </div>

      {sections.map((section) => (
        <section
          key={section.title}
          className={
            section.tone === 'emphasis'
              ? 'rounded-[20px] border-2 border-a40/35 bg-a10/40 px-4 py-4'
              : 'rounded-[20px] border border-line bg-wh px-4 py-4 shadow-sm'
          }
        >
          <div className="mb-2 flex items-center gap-2">
            {section.tone === 'emphasis' ? (
              <ShieldAlert className="h-4 w-4 shrink-0 text-a50" aria-hidden />
            ) : null}
            <h3 className="font-brand text-base font-bold text-i0">{t(section.title)}</h3>
          </div>
          {section.body ? (
            <p className="font-body text-sm leading-relaxed text-i1">{t(section.body)}</p>
          ) : null}
          {section.bullets ? (
            <ul className="mt-2 space-y-2 font-body text-sm leading-relaxed text-i1">
              {section.bullets.map((key) => (
                <li key={key} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-d60" aria-hidden />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}

      <p className="text-center font-body text-xs text-i3">{t('settings.legalReviewed')}</p>
      <p className="text-center font-body text-[11px] leading-relaxed text-i3">
        {t('settings.legalCounselNote')}
      </p>
    </div>
  );
};

export default LegalTermsPanel;
