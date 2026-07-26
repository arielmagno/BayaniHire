import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Calendar, CheckCircle2, ChevronRight, Clock, ExternalLink, Shield, ShieldCheck, X } from 'lucide-react';
import { Certification } from '../../types/matching';

interface CertificationsTabProps {
  certifications: Certification[];
}

export const CertificationsTab: React.FC<CertificationsTabProps> = ({ certifications }) => {
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);

  const fmt = (date: Date | string) =>
    new Date(date).toLocaleDateString('en-PH', { year: 'numeric', month: 'short' });

  const fmtFull = (date: Date | string) =>
    new Date(date).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });

  const isExpired = (cert: Certification) =>
    cert.expiryDate != null && new Date(cert.expiryDate) < new Date();

  const sortedCerts = [...certifications].sort((a, b) => {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    const aExp = isExpired(a), bExp = isExpired(b);
    if (aExp !== bExp) return aExp ? 1 : -1;
    return new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime();
  });

  return (
    <div data-presence="operational" className="space-y-3 font-body text-i0">
      {certifications.length === 0 ? (
        <div className="flex flex-col items-center py-14 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-d5 border border-line">
            <Award className="h-8 w-8 text-d60/40" />
          </div>
          <p className="font-brand font-bold text-lg text-i0">No certifications yet</p>
          <p className="mt-1 font-body text-base text-i2 max-w-[280px]">
            Add NC, TESDA, or other professional certificates.
          </p>
        </div>
      ) : (
        sortedCerts.map((cert) => {
          const expired = isExpired(cert);
          const daysUntilExpiry = cert.expiryDate
            ? Math.ceil((new Date(cert.expiryDate).getTime() - Date.now()) / 86400000)
            : null;
          const expiringSoon = daysUntilExpiry !== null && daysUntilExpiry > 0 && daysUntilExpiry <= 30;

          return (
            <motion.button
              key={cert.id}
              type="button"
              onClick={() => setSelectedCert(cert)}
              className={`w-full flex gap-3 rounded-2xl border p-4 text-left transition-all hover:shadow-md ${
                expired
                  ? 'border-line bg-bg opacity-70'
                  : cert.verified
                  ? 'border-pos/30 bg-pos-bg'
                  : 'border-line bg-wh hover:border-d30'
              }`}
              whileTap={{ scale: 0.98 }}
            >
              {/* Icon */}
              <div className={`w-12 h-12 flex-shrink-0 rounded-xl flex items-center justify-center ${
                cert.verified ? 'bg-pos/15' : expired ? 'bg-i0/8' : 'bg-d5'
              }`}>
                {cert.verified ? (
                  <ShieldCheck className="w-6 h-6 text-pos" />
                ) : expired ? (
                  <Award className="w-6 h-6 text-i3" />
                ) : (
                  <Award className="w-6 h-6 text-d60" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className={`font-brand font-bold text-base leading-tight ${expired ? 'text-i2' : 'text-i0'}`}>
                      {cert.name}
                    </p>
                    <p className="font-body text-base text-i2 mt-0.5 truncate">{cert.issuer}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    {cert.verified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-pos/15 text-pos rounded-full font-body text-sm font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                    {expired && (
                      <span className="inline-flex px-2.5 py-1 bg-i0/10 text-i3 rounded-full font-body text-sm font-bold">
                        Expired
                      </span>
                    )}
                    {expiringSoon && !expired && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-a50/15 text-a50 rounded-full font-body text-sm font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        {daysUntilExpiry}d left
                      </span>
                    )}
                  </div>
                </div>

                {/* Dates row */}
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <span className="flex items-center gap-1 font-body text-sm text-i3">
                    <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                    {fmt(cert.issueDate)}
                  </span>
                  {cert.expiryDate && (
                    <span className={`flex items-center gap-1 font-body text-sm ${expired ? 'text-neg' : expiringSoon ? 'text-a50' : 'text-i3'}`}>
                      <Shield className="w-3.5 h-3.5 flex-shrink-0" />
                      Exp: {fmt(cert.expiryDate)}
                    </span>
                  )}
                  {cert.credentialId && (
                    <span className="font-body text-sm font-semibold text-i3 truncate max-w-[120px]">
                      #{cert.credentialId}
                    </span>
                  )}
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-i3 flex-shrink-0 mt-1 self-start" />
            </motion.button>
          );
        })
      )}

      {/* Detail bottom-sheet */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            className="fixed inset-0 bg-i0/50 backdrop-blur-sm flex items-end justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCert(null)}
          >
            <motion.div
              className="bg-wh rounded-3xl w-full max-w-md overflow-hidden"
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className={`px-5 pt-5 pb-4 ${selectedCert.verified ? 'bg-pos-bg' : 'bg-wh'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-12 h-12 flex-shrink-0 rounded-xl flex items-center justify-center ${
                      selectedCert.verified ? 'bg-pos/15' : 'bg-d5'
                    }`}>
                      {selectedCert.verified
                        ? <ShieldCheck className="w-6 h-6 text-pos" />
                        : <Award className="w-6 h-6 text-d60" />
                      }
                    </div>
                    <div className="min-w-0">
                      <p className="font-brand font-bold text-xl text-i0 leading-tight">{selectedCert.name}</p>
                      <p className="font-body text-base text-i2">{selectedCert.issuer}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCert(null)}
                    className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full bg-bg hover:bg-d5 transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5 text-i2" />
                  </button>
                </div>

                {selectedCert.verified && (
                  <div className="mt-3 flex items-center gap-1.5 text-pos">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-body text-base font-bold">Admin Verified by HireHero</span>
                  </div>
                )}
              </div>

              {/* Cert image */}
              {selectedCert.imageUrl && (
                <div className="mx-5 mb-4 rounded-2xl overflow-hidden border border-line">
                  <img src={selectedCert.imageUrl} alt={selectedCert.name} className="w-full h-auto" />
                </div>
              )}

              {/* Details */}
              <div className="px-5 pb-6 space-y-3">
                {[
                  { label: 'Issuer', value: selectedCert.issuer },
                  {
                    label: 'Issue Date',
                    value: fmtFull(selectedCert.issueDate),
                  },
                  selectedCert.expiryDate
                    ? {
                        label: 'Expiry Date',
                        value: fmtFull(selectedCert.expiryDate),
                        highlight: isExpired(selectedCert) ? 'text-neg' : undefined,
                      }
                    : null,
                  selectedCert.credentialId
                    ? { label: 'Credential ID', value: selectedCert.credentialId, mono: true }
                    : null,
                ]
                  .filter(Boolean)
                  .map((row) => {
                    const r = row as { label: string; value: string; highlight?: string; mono?: boolean };
                    return (
                      <div key={r.label} className="flex items-center justify-between gap-4 py-2 border-b border-line/60 last:border-0">
                        <span className="font-body text-base text-i2 flex-shrink-0">{r.label}</span>
                        <span className={`font-body text-base font-semibold text-right ${r.highlight ?? 'text-i0'} ${r.mono ? 'text-sm tracking-wide' : ''}`}>
                          {r.value}
                        </span>
                      </div>
                    );
                  })}

                {!selectedCert.verified && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl bg-a50/10 border border-a50/25 px-3 py-2.5">
                    <Clock className="w-4 h-4 text-a50 flex-shrink-0 mt-0.5" />
                    <p className="font-body text-sm text-i1 leading-relaxed">
                      This certification has not been verified by HireHero admins.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
