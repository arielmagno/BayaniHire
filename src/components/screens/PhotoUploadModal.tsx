/**
 * PhotoUploadModal Component
 * Modal for uploading and cropping profile photos
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Loader, Upload, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { uploadProfilePhoto } from '../../lib/userAPI';
import { useErrorToast, useSuccessToast } from '../ui';

/** Allow large originals; uploads are compressed before Storage (~500 KB target). */
const MAX_PICK_BYTES = 12 * 1024 * 1024;

interface PhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  onPhotoUploaded: (photoURL: string) => void;
}

export const PhotoUploadModal: React.FC<PhotoUploadModalProps> = ({
  isOpen,
  onClose,
  userId,
  onPhotoUploaded,
}) => {
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewURL, setPreviewURL] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      errorToast('Invalid file type', 'Please select an image file (JPG, PNG, etc.)');
      return;
    }

    if (file.size > MAX_PICK_BYTES) {
      errorToast(
        'Masyadong malaki ang file',
        'Pumili ng larawan hanggang ~12 MB. Ikokompress naming bago mag-upload (~500 KB target).',
      );
      return;
    }

    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewURL(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    try {
      const photoURL = await uploadProfilePhoto(userId, selectedFile);
      successToast('Photo updated successfully', 'Your profile photo has been updated.');
      onPhotoUploaded(photoURL);
      onClose();
    } catch (error) {
      console.error('Error uploading photo:', error);
      errorToast('Failed to upload photo', 'Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setPreviewURL(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-i0/65 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            data-presence="focused"
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-wh rounded-[20px] shadow-toast z-50 overflow-hidden flex flex-col font-body"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h2 className="font-brand text-xl font-bold text-i0">Upload Photo</h2>
              <button
                onClick={handleClose}
                className="min-h-11 min-w-11 p-2 hover:bg-d5 rounded-full transition-colors flex items-center justify-center"
              >
                <X className="w-5 h-5 text-i2" />
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-6">
              {!previewURL ? (
                <>
                  {/* Upload Area */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-line rounded-[28px] p-12 text-center cursor-pointer hover:border-d60 hover:bg-d5 transition-all"
                  >
                    <Camera className="w-12 h-12 text-i3 mx-auto mb-4" />
                    <p className="text-sm font-semibold text-i1 mb-2">
                      Click to upload a photo
                    </p>
                    <p className="text-xs text-i2">
                      JPG, PNG o GIF — hanggang ~12 MB; awtomatikong pinakikeup ang file (~500 KB) para
                      sa mas mababang gastos sa Storage.
                    </p>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </>
              ) : (
                <>
                  {/* Preview */}
                  <div className="space-y-4">
                    <div className="relative w-full aspect-square rounded-[28px] overflow-hidden bg-bg border border-line">
                      <img src={previewURL} alt="Preview" className="w-full h-full object-cover" />
                    </div>

                    <button
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewURL(null);
                      }}
                      className="w-full min-h-11 py-2 text-sm text-i2 hover:text-i0 transition-colors"
                    >
                      Choose a different photo
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            {previewURL && (
              <div className="flex gap-3 px-6 py-4 border-t border-line bg-bg">
                <button
                  onClick={handleClose}
                  className="flex-1 min-h-11 py-3 px-4 bg-wh border border-line text-i1 font-semibold rounded-2xl hover:bg-d5 transition-colors"
                  disabled={isUploading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="flex-1 min-h-11 py-3 px-4 bg-a50 text-wh font-semibold rounded-2xl hover:bg-a60 transition-colors shadow-apoy flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload Photo
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
