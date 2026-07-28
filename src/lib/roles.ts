/**
 * Marketplace identity helpers.
 * Canonical storage: roles.worker / roles.client + persisted activeView.
 * Legacy accountType / type remain read-compatible during migration.
 */

import type { AccountType, UserProfile } from '../types/matching';

export type MarketplaceRoles = {
  worker: boolean;
  client: boolean;
};

/** Hire = client/hirer view; Offer = worker/provider view */
export type ActiveView = 'hire' | 'offer';

export const DEFAULT_BOTH_ROLES: MarketplaceRoles = { worker: true, client: true };

export function isActiveView(value: unknown): value is ActiveView {
  return value === 'hire' || value === 'offer';
}

export function resolveRoles(
  profile: Pick<UserProfile, 'roles' | 'type' | 'accountType'> | null | undefined,
): MarketplaceRoles {
  if (!profile) return { worker: false, client: false };

  if (profile.roles && typeof profile.roles === 'object') {
    return {
      worker: profile.roles.worker === true,
      client: profile.roles.client === true,
    };
  }

  // Product default: both capabilities when dual-role type is set
  if (profile.type === 'both') return { ...DEFAULT_BOTH_ROLES };

  if (profile.accountType === 'hiring-manager' || profile.type === 'client') {
    return { worker: false, client: true };
  }

  if (profile.accountType === 'freelancer' || profile.type === 'worker') {
    return { worker: true, client: false };
  }

  return { worker: false, client: false };
}

export function resolveActiveView(
  profile: Pick<UserProfile, 'activeView' | 'accountType' | 'type'> | null | undefined,
): ActiveView {
  if (!profile) return 'hire';
  if (isActiveView(profile.activeView)) return profile.activeView;
  if (profile.accountType === 'hiring-manager' || profile.type === 'client') return 'hire';
  return 'offer';
}

export function hasMarketplaceIdentity(
  profile: Pick<UserProfile, 'roles' | 'accountType' | 'type'> | null | undefined,
): boolean {
  if (!profile) return false;
  const roles = resolveRoles(profile);
  if (roles.worker || roles.client) return true;
  return Boolean(profile.accountType);
}

export function isDualRoleProfile(
  profile: Pick<UserProfile, 'roles' | 'type' | 'accountType'> | null | undefined,
): boolean {
  const roles = resolveRoles(profile);
  return roles.worker && roles.client;
}

export function activeViewToAccountType(view: ActiveView): AccountType {
  return view === 'hire' ? 'hiring-manager' : 'freelancer';
}

export function accountTypeToActiveView(accountType: AccountType): ActiveView {
  return accountType === 'hiring-manager' ? 'hire' : 'offer';
}

/**
 * Role selection chooses the starting activeView.
 * When dual-role is enabled (default), both capabilities are granted.
 */
export function rolesAndViewFromSelection(
  selection: AccountType | 'both',
  dualRoleEnabled = true,
): { roles: MarketplaceRoles; activeView: ActiveView } {
  const activeView: ActiveView =
    selection === 'hiring-manager' ? 'hire' : selection === 'freelancer' ? 'offer' : 'hire';

  if (dualRoleEnabled || selection === 'both') {
    return { roles: { ...DEFAULT_BOTH_ROLES }, activeView };
  }

  if (selection === 'hiring-manager') {
    return { roles: { worker: false, client: true }, activeView: 'hire' };
  }

  return { roles: { worker: true, client: false }, activeView: 'offer' };
}

/** Legacy mirrors so older clients keep working during migration. */
export function legacyFieldsFromRoles(
  roles: MarketplaceRoles,
  activeView: ActiveView,
): { accountType: AccountType; type: 'worker' | 'client' | 'both' } {
  const accountType = activeViewToAccountType(activeView);
  if (roles.worker && roles.client) return { accountType, type: 'both' };
  if (roles.client) return { accountType: 'hiring-manager', type: 'client' };
  return { accountType: 'freelancer', type: 'worker' };
}

export function canPostJobs(
  profile: Pick<UserProfile, 'roles' | 'type' | 'accountType'> | null | undefined,
): boolean {
  return resolveRoles(profile).client;
}

export function canOfferServices(
  profile: Pick<UserProfile, 'roles' | 'type' | 'accountType'> | null | undefined,
): boolean {
  return resolveRoles(profile).worker;
}
