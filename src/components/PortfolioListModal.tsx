/**
 * PortfolioListModal
 * Shows user's portfolio items from their profile in a modal
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Calendar, DollarSign, Image as ImageIcon, Timer, X } from 'lucide-react';
import React from 'react';
import type { PortfolioItem } from '../types/matching';

interface PortfolioListModalProps {
  isOpen: boolean;
  onClose: () => void;
  portfolioItems: PortfolioItem[];
  userName: string;
}

export const PortfolioListModal: React.FC<PortfolioListModalProps> = ({
  isOpen,
  onClose,
  portfolioItems,
  userName,
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center font-body">
        {/* Backdrop — dark scrim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-d90/80"
        />

        {/* Modal */}
        <motion.div
          data-presence="focused"
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          className="relative w-full max-w-2xl bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast overflow-hidden z-10 max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-line bg-wh sticky top-0 z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-d10 rounded-full flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-d60" />
                </div>
                <div>
                  <h2 className="font-brand font-bold text-lg text-i0">Portfolio</h2>
                  <p className="font-body text-sm text-i2">{userName}'s work</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="min-w-11 min-h-11 flex items-center justify-center rounded-full hover:bg-d5 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                aria-label="Close portfolio"
              >
                <X className="w-5 h-5 text-i1" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5">
            {portfolioItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-20 h-20 bg-i0/5 rounded-full flex items-center justify-center mb-4">
                  <Briefcase className="w-10 h-10 text-i3" />
                </div>
                <p className="font-brand font-bold text-base text-i0 mb-2">No Portfolio Items</p>
                <p className="font-body text-sm text-i2 text-center max-w-xs">
                  {userName} hasn't added any portfolio items yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {portfolioItems.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-wh rounded-[28px] overflow-hidden border border-line shadow-sm hover:border-d60 transition-colors"
                  >
                    {/* Images */}
                    {item.images && item.images.length > 0 && (
                      <div className="relative h-48 w-full bg-i0/5">
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://via.placeholder.com/400x300?text=No+Image';
                          }}
                        />
                        {item.images.length > 1 && (
                          <div className="absolute top-3 right-3 bg-d90 rounded-xl px-2 py-1 flex items-center gap-1 shadow-sm">
                            <ImageIcon className="w-3 h-3 text-wh" />
                            <span className="font-body font-bold text-xs text-wh">
                              +{item.images.length - 1}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Details */}
                    <div className="p-4 space-y-3">
                      {/* Header */}
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-brand font-bold text-base text-i0 flex-1">
                            {item.title}
                          </h3>
                          <span className="bg-d10 text-d60 rounded-full px-2 py-1 font-body font-bold text-xs whitespace-nowrap">
                            {item.skillCategory}
                          </span>
                        </div>
                        <p className="font-body text-sm text-i1 leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      </div>

                      {/* Meta information */}
                      <div className="flex flex-wrap items-center gap-3 text-i2">
                        {item.completedDate && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span className="font-body text-xs">
                              {new Date(item.completedDate).toLocaleDateString('en-US', {
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        )}
                        {item.projectDuration && (
                          <div className="flex items-center gap-1">
                            <Timer className="w-3.5 h-3.5" />
                            <span className="font-body text-xs">{item.projectDuration}</span>
                          </div>
                        )}
                        {item.budgetRange && (
                          <div className="flex items-center gap-1">
                            <DollarSign className="w-3.5 h-3.5" />
                            <span className="font-body text-xs">{item.budgetRange}</span>
                          </div>
                        )}
                      </div>

                      {/* Client name */}
                      {item.clientName && (
                        <div className="pt-2 border-t border-line">
                          <p className="font-body text-xs text-i2">
                            Client: <span className="font-bold text-i1">{item.clientName}</span>
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-4 bg-wh border-t border-line sticky bottom-0">
            <button
              onClick={onClose}
              className="w-full min-h-11 bg-d60 hover:bg-d70 text-wh rounded-xl py-3 font-body font-bold text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
