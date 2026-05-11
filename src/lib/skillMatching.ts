// Skill-based matching utility for two-way profile matching
import { UserProfile } from '../types/matching';
import { calculateDistance } from './matchingAlgorithm';

/**
 * Match profiles based on user type and skills
 * - Clients see Workers who have the skills they need
 * - Workers see Clients who need the skills they offer
 */
export function getMatchingProfiles(
  currentUser: UserProfile,
  allProfiles: Record<string, UserProfile>,
  maxDistance: number = 25
): UserProfile[] {
  const profilesArray = Object.values(allProfiles);
  
  // Filter out current user
  const otherProfiles = profilesArray.filter(p => p.id !== currentUser.id);
  
  console.log('🔍 Skill matching started:', {
    currentUserType: currentUser.type,
    currentUserSkills: currentUser.skills,
    totalOtherProfiles: otherProfiles.length,
    maxDistance: `${maxDistance}km`
  });
  
  // Determine matching logic based on current user type
  if (currentUser.type === 'client') {
    // Client looking for workers: Match workers who have skills the client needs
    const matchedProfiles = otherProfiles.filter(profile => {
      // Must be a worker
      if (profile.type !== 'worker') return false;
      
      // Check distance
      const distance = calculateDistance(
        currentUser.location.lat,
        currentUser.location.lng,
        profile.location.lat,
        profile.location.lng
      );
      if (distance > maxDistance) return false;
      
      // Check skill match: Does worker have any skills the client needs?
      const hasMatchingSkill = currentUser.skills.some(clientNeed =>
        profile.skills.some(workerSkill =>
          skillsMatch(clientNeed, workerSkill)
        )
      );
      
      return hasMatchingSkill;
    });
    
    console.log('✅ Client matching results:', {
      matched: matchedProfiles.length,
      firstFew: matchedProfiles.slice(0, 3).map(p => ({
        id: p.id,
        name: p.name,
        skills: p.skills
      }))
    });
    
    return matchedProfiles;
  } else if (currentUser.type === 'worker') {
    // Worker looking for jobs: Match clients who need the worker's skills
    const matchedProfiles = otherProfiles.filter(profile => {
      // Must be a client
      if (profile.type !== 'client') return false;
      
      // Check distance
      const distance = calculateDistance(
        currentUser.location.lat,
        currentUser.location.lng,
        profile.location.lat,
        profile.location.lng
      );
      if (distance > maxDistance) return false;
      
      // Check skill match: Does worker have skills the client needs?
      const hasMatchingSkill = currentUser.skills.some(workerSkill =>
        profile.skills.some(clientNeed =>
          skillsMatch(workerSkill, clientNeed)
        )
      );
      
      return hasMatchingSkill;
    });
    
    console.log('✅ Worker matching results:', {
      matched: matchedProfiles.length,
      firstFew: matchedProfiles.slice(0, 3).map(p => ({
        id: p.id,
        name: p.name,
        skills: p.skills
      }))
    });
    
    return matchedProfiles;
  }
  
  // If type is 'both', show all matching profiles within distance
  return otherProfiles.filter(profile => {
    const distance = calculateDistance(
      currentUser.location.lat,
      currentUser.location.lng,
      profile.location.lat,
      profile.location.lng
    );
    return distance <= maxDistance;
  });
}

/**
 * Check if two skills match (fuzzy matching)
 * Examples:
 * - "Plumbing" matches "Plumber", "Plumbing", "Pipe Installation"
 * - "Electrical" matches "Electrician", "Electrical", "Wiring"
 */
function skillsMatch(skill1: string, skill2: string): boolean {
  const s1 = skill1.toLowerCase().trim();
  const s2 = skill2.toLowerCase().trim();
  
  // Exact match
  if (s1 === s2) return true;
  
  // Partial match (one contains the other)
  if (s1.includes(s2) || s2.includes(s1)) return true;
  
  // Skill synonyms/related terms
  const skillGroups = [
    ['plumbing', 'plumber', 'pipe', 'leak', 'water system'],
    ['electrical', 'electrician', 'wiring', 'electric', 'cctv'],
    ['carpentry', 'carpenter', 'woodwork', 'furniture', 'cabinet'],
    ['cleaning', 'cleaner', 'laundry', 'housekeeping'],
    ['painting', 'painter', 'paint', 'wall'],
    ['masonry', 'mason', 'concrete', 'tiling', 'tile'],
    ['welding', 'welder', 'metal', 'fabrication'],
    ['aircon', 'air conditioning', 'ac repair', 'hvac'],
    ['gardening', 'landscaping', 'lawn', 'garden'],
    ['roofing', 'roof repair', 'waterproofing'],
    ['pest control', 'termite', 'fumigation'],
    ['driver', 'delivery', 'transport', 'moving'],
    ['nanny', 'childcare', 'baby care', 'yaya'],
    ['tutoring', 'tutor', 'teaching', 'education'],
    ['beauty', 'hair', 'makeup', 'salon'],
    ['massage', 'spa', 'wellness', 'therapy'],
    ['photography', 'photo', 'videography', 'video'],
    ['it', 'computer', 'tech support', 'network'],
    ['security', 'guard', 'cctv monitoring'],
    ['accounting', 'bookkeeping', 'finance'],
  ];
  
  // Check if both skills are in the same group
  for (const group of skillGroups) {
    const s1InGroup = group.some(term => s1.includes(term) || term.includes(s1));
    const s2InGroup = group.some(term => s2.includes(term) || term.includes(s2));
    
    if (s1InGroup && s2InGroup) return true;
  }
  
  return false;
}

/**
 * Get all profiles within expanded distance
 */
export function getProfilesWithinDistance(
  currentUser: UserProfile,
  allProfiles: Record<string, UserProfile>,
  maxDistance: number
): UserProfile[] {
  const profilesArray = Object.values(allProfiles);
  
  return profilesArray
    .filter(p => p.id !== currentUser.id)
    .filter(profile => {
      const distance = calculateDistance(
        currentUser.location.lat,
        currentUser.location.lng,
        profile.location.lat,
        profile.location.lng
      );
      return distance <= maxDistance;
    });
}
