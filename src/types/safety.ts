// Safety and Trust System Types

export interface Report {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: 'harassment' | 'fake-profile' | 'inappropriate-content' | 'spam' | 'safety-concern' | 'other';
  description: string;
  timestamp: Date;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  reviewedBy?: string;
  reviewedAt?: Date;
  actionTaken?: string;
}

export interface BlockedUser {
  id: string;
  blockerId: string;
  blockedUserId: string;
  timestamp: Date;
  reason?: string;
}

export interface Review {
  id: string;
  reviewerId: string;
  reviewedUserId: string;
  jobId?: string;
  rating: number; // 1-5
  wouldHireAgain: boolean;
  completedOnTime: boolean;
  communication: number; // 1-5
  quality: number; // 1-5
  comment?: string;
  timestamp: Date;
}

export interface ReputationMetrics {
  userId: string;
  totalJobs: number;
  completedJobs: number;
  completionRate: number; // 0-100
  averageRating: number; // 0-5
  averageResponseTime: number; // in hours
  wouldHireAgainRate: number; // 0-100
  onTimeRate: number; // 0-100
  communicationScore: number; // 1-5
  qualityScore: number; // 1-5
  lastUpdated: Date;
}

export interface VerificationDocument {
  id: string;
  userId: string;
  type: 'phone' | 'portfolio' | 'government-id' | 'business-permit';
  tier: 1 | 2 | 3 | 4;
  status: 'pending' | 'approved' | 'rejected';
  documentURL?: string;
  metadata?: Record<string, any>;
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  rejectionReason?: string;
}

export interface MatchReason {
  targetId: string;
  primaryReason: string;
  factors: {
    distance?: { score: number; value: string };
    skills?: { score: number; matchedSkills: string[] };
    rating?: { score: number; value: number };
    availability?: { score: number; availableNow: boolean };
    responseTime?: { score: number; value: number };
  };
  totalScore: number;
}
