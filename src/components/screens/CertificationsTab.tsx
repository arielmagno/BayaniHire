import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Calendar, CheckCircle, X, ExternalLink, ShieldCheck } from 'lucide-react';
import { Certification } from '../../types/matching';
import { Badge } from '../ui';

interface CertificationsTabProps {
  certifications: Certification[];
}

export const CertificationsTab: React.FC<CertificationsTabProps> = ({ certifications }) => {
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-PH', { 
      year: 'numeric', 
      month: 'short' 
    });
  };

  const isExpired = (cert: Certification) => {
    if (!cert.expiryDate) return false;
    return new Date(cert.expiryDate) < new Date();
  };

  const sortedCerts = [...certifications].sort((a, b) => {
    // Verified first
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    // Non-expired first
    const aExpired = isExpired(a);
    const bExpired = isExpired(b);
    if (aExpired !== bExpired) return aExpired ? 1 : -1;
    // Most recent first
    return new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime();
  });

  return (
    <div className="space-y-4">
      {certifications.length === 0 ? (
        <div className="text-center py-12">
          <Award className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No certifications yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedCerts.map((cert) => {
            const expired = isExpired(cert);
            return (
              <motion.div
                key={cert.id}
                onClick={() => setSelectedCert(cert)}
                className="bg-white border border-gray-200 rounded-xl p-4 cursor-pointer hover:border-[#16A696] transition-colors"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    cert.verified 
                      ? 'bg-green-50' 
                      : expired 
                      ? 'bg-gray-50' 
                      : 'bg-blue-50'
                  }`}>
                    {cert.verified ? (
                      <ShieldCheck className="w-6 h-6 text-green-600" />
                    ) : (
                      <Award className={`w-6 h-6 ${expired ? 'text-gray-400' : 'text-blue-600'}`} />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className={`font-semibold ${expired ? 'text-gray-500' : 'text-gray-900'}`}>
                        {cert.name}
                      </h4>
                      {cert.verified && (
                        <Badge variant="success" className="text-xs">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                      {expired && (
                        <Badge variant="default" className="text-xs bg-gray-100 text-gray-600">
                          Expired
                        </Badge>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">{cert.issuer}</p>
                    
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>Issued {formatDate(cert.issueDate)}</span>
                      </div>
                      {cert.expiryDate && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span className={expired ? 'text-red-600' : ''}>
                            Expires {formatDate(cert.expiryDate)}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {cert.credentialId && (
                      <p className="text-xs text-gray-400 mt-1 font-mono">
                        ID: {cert.credentialId}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Certification Detail Modal */}
      <AnimatePresence>
        {selectedCert && (
          <motion.div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-6 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedCert(null)}
          >
            <motion.div
              className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">Certification Details</h3>
                <button
                  onClick={() => setSelectedCert(null)}
                  className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {selectedCert.imageUrl && (
                <div className="mb-4 rounded-xl overflow-hidden">
                  <img
                    src={selectedCert.imageUrl}
                    alt={selectedCert.name}
                    className="w-full h-auto"
                  />
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900 text-lg mb-1">
                    {selectedCert.name}
                  </h4>
                  {selectedCert.verified && (
                    <div className="flex items-center gap-2 text-green-600 mb-2">
                      <ShieldCheck className="w-5 h-5" />
                      <span className="text-sm font-medium">Admin Verified</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Issuing Organization</span>
                    <span className="font-medium text-gray-900">{selectedCert.issuer}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Issue Date</span>
                    <span className="font-medium text-gray-900">
                      {new Date(selectedCert.issueDate).toLocaleDateString('en-PH', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                  {selectedCert.expiryDate && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Expiry Date</span>
                      <span className={`font-medium ${
                        isExpired(selectedCert) ? 'text-red-600' : 'text-gray-900'
                      }`}>
                        {new Date(selectedCert.expiryDate).toLocaleDateString('en-PH', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  )}
                  {selectedCert.credentialId && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Credential ID</span>
                      <span className="font-mono text-xs text-gray-900">{selectedCert.credentialId}</span>
                    </div>
                  )}
                </div>

                {!selectedCert.verified && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                    <p className="text-xs text-amber-800">
                      This certification has not been verified by BayaniHire admins yet.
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
