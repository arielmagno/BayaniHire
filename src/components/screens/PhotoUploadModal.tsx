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
            className="fixed inset-0 bg-black/50 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-white rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="font-brand text-xl font-bold text-gray-900">Upload Photo</h2>
              <button
                onClick={handleClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-6">
              {!previewURL ? (
                <>
                  {/* Upload Area */}
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center cursor-pointer hover:border-d60 hover:bg-teal-50/50 transition-all"
                  >
                    <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-sm font-semibold text-gray-700 mb-2">
                      Click to upload a photo
                    </p>
                    <p className="text-xs text-gray-500">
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
                    <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-gray-100">
                      <img src={previewURL} alt="Preview" className="w-full h-full object-cover" />
                    </div>

                    <button
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewURL(null);
                      }}
                      className="w-full py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                    >
                      Choose a different photo
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            {previewURL && (
              <div className="flex gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
                <button
                  onClick={handleClose}
                  className="flex-1 py-3 px-4 bg-white border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors"
                  disabled={isUploading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  className="flex-1 py-3 px-4 bg-d60 text-white font-semibold rounded-lg hover:bg-d60/90 transition-colors shadow-md flex items-center justify-center gap-2"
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
