/**
 * Full-screen focused edit profile — preferred over EditProfileModal sheet.
 */

import React from 'react';
import type { UserProfile } from '../../types/matching';
import {
  EditProfileModal,
  type EditProfileFocusField,
  type EditProfileSectionKey,
} from './EditProfileModal';

export interface EditProfileScreenProps {
  user: UserProfile;
  onBack: () => void;
  onSaved?: (updated: Partial<UserProfile>) => void | Promise<void>;
  initialSection?: EditProfileSectionKey;
  focusField?: EditProfileFocusField;
  initialRoleTab?: 'worker' | 'employer';
}

export const EditProfileScreen: React.FC<EditProfileScreenProps> = ({
  user,
  onBack,
  onSaved,
  initialSection,
  focusField,
  initialRoleTab,
}) => {
  return (
    <EditProfileModal
      presentation="page"
      isOpen
      user={user}
      onClose={onBack}
      initialSection={initialSection}
      focusField={focusField}
      initialRoleTab={initialRoleTab}
      onSave={(updated) => {
        void onSaved?.(updated);
      }}
    />
  );
};
