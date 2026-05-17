import type { UserProfile } from '../types/matching';

export function resolveBrowseRole(profile: UserProfile): 'freelancer' | 'hiring-manager' {
  if (profile.accountType === 'hiring-manager' || profile.type === 'client') {
    return 'hiring-manager';
  }
  return 'freelancer';
}

export function browseRoleLabel(role: 'freelancer' | 'hiring-manager'): string {
  return role === 'hiring-manager' ? 'Client' : 'Worker';
}
