// Matching System Types and Interfaces

// Enhanced Profile Data Types
export interface PortfolioItem {
  id: string;
  skillCategory: string; // 'Carpentry', 'Plumbing', 'Electrical', etc.
  title: string;
  description: string;
  images: string[];
  completedDate: Date;
  clientName?: string; // Anonymous or named
  projectDuration?: string; // "2 days", "1 week"
  budgetRange?: string; // "₱5,000-₱10,000"
}

export interface Certification {
  id: string;
  name: string;
  issuer: string; // 'TESDA', 'CHED', 'Company Name'
  issueDate: Date;
  expiryDate?: Date;
  credentialId?: string;
  imageUrl?: string;
  verified: boolean; // Admin-verified
}

export interface Testimonial {
  id: string;
  clientId: string;
  clientName: string;
  rating: number;
  comment: string;
  workType: string; // 'Electrical Installation'
  completedDate: Date;
  wouldHireAgain: boolean;
  photos?: string[]; // Before/after photos
}

export interface WorkHistory {
  id: string;
  company?: string;
  role: string;
  skillCategory: string;
  startDate: Date;
  endDate?: Date; // null = current job
  description: string;
  isCurrentJob: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  photoURL?: string;
  skills: string[];
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  rating?: number;
  responseTime?: number; // in hours
  completionRate?: number; // 0-100
  verificationTier?: 1 | 2 | 3 | 4;
  lastActive?: Date;
  createdAt: Date;
  type: 'worker' | 'client' | 'both';
  availability?: {
    availableNow: boolean;
    schedule?: { [key: string]: boolean }; // day of week
  };
  
  // Enhanced Profile Fields
  yearsOfExperience?: number;
  bio?: string;
  tagline?: string; // Short catchphrase (e.g., "20 Years Master Electrician")
  portfolioItems?: PortfolioItem[];
  certifications?: Certification[];
  testimonials?: Testimonial[];
  workHistory?: WorkHistory[];
  languages?: string[]; // ['Cebuano', 'Tagalog', 'English']
  serviceAreas?: string[]; // ['Cebu City', 'Mandaue', 'Lapu-Lapu']
}

export interface Like {
  id: string;
  userId: string;
  targetId: string;
  type: 'like' | 'superlike' | 'pass';
  timestamp: Date;
  mode: 'worker' | 'rental';
}

export interface Match {
  id: string;
  user1Id: string;
  user2Id: string;
  matchedAt: Date;
  conversationId?: string;
  status: 'active' | 'archived';
  mode: 'worker' | 'rental';
}

export interface UserPreferences {
  userId: string;
  seekingSkills: string[];
  maxDistance: number; // in km
  priceRange?: {
    min: number;
    max: number;
  };
  availability?: string[];
  onlyVerified?: boolean;
  minRating?: number;
}

export interface MatchScore {
  targetId: string;
  totalScore: number;
  breakdown: {
    distance: number;
    skills: number;
    rating: number;
    responseTime: number;
    recency: number;
  };
}

export interface CardStack {
  userId: string;
  cards: string[]; // array of target user IDs
  generatedAt: Date;
  mode: 'worker' | 'rental';
}

export type SwipeAction = 'like' | 'superlike' | 'pass';

export interface SwipeResult {
  action: SwipeAction;
  targetId: string;
  isMatch: boolean;
  matchId?: string;
}
