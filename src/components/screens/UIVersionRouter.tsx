/**
 * UI Version Router
 *
 * Routes between v1 and v2 UI implementations based on feature flag
 */

import { type FC, type ReactNode } from 'react';
import { getUIVersion } from '../../lib/featureFlags';

interface UIVersionRouterProps {
  v1Component: ReactNode;
  v2Component: ReactNode;
}

/**
 * Conditionally render v1 or v2 component based on user preference
 */
export const UIVersionRouter: FC<UIVersionRouterProps> = ({ v1Component, v2Component }) => {
  const uiVersion = getUIVersion();

  return <>{uiVersion === 'v2' ? v2Component : v1Component}</>;
};

interface WithUIVersionProps {
  children: (uiVersion: 'v1' | 'v2') => ReactNode;
}

/**
 * Render prop pattern for UI version routing
 */
export const WithUIVersion: FC<WithUIVersionProps> = ({ children }) => {
  const uiVersion = getUIVersion();
  return <>{children(uiVersion)}</>;
};
