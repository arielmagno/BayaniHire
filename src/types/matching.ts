// Matching System Types and Interfaces

// Enhanced Profile Data Types
export interface PortfolioItem {
  id: string;
  skillCategory: string; // 'Carpentry', 'Plumbing', 'Electrical', etc.
  title: string;
  description: string;
  images: string[];
  /** Where the showcased work happened (shown in portfolio detail) */
  projectLocation?: string;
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
  /** Skills tied to this credential (e.g. NC II Plumbing). User-managed; separate from admin identity verification. */
  relatedSkills?: string[];
  verified: boolean; // Admin-verified credential (optional review queue)
}

/** Government ID review — independent from NC/TESDA certifications. */
export type IdentityVerificationStatus = 'none' | 'pending_review' | 'approved' | 'rejected';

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

// Account Type: Freelancer offers services, Hiring Manager posts jobs
// Legacy active-view mirror — prefer roles + activeView (Phase 1).
export type AccountType = 'freelancer' | 'hiring-manager';

/** Canonical capability flags (Phase 1). Both default true for new accounts. */
export interface MarketplaceRoles {
  worker: boolean;
  client: boolean;
}

/** Persisted Hire / Offer-services view */
export type ActiveView = 'hire' | 'offer';

// Availability Calendar for Freelancers (Airbnb-style)
export interface AvailabilityCalendar {
  // Date-based availability (blocked dates)
  blockedDates: string[]; // ISO date strings (e.g., '2026-05-15')

  // Time slot availability per day of week
  weeklySchedule: {
    monday: TimeSlot[];
    tuesday: TimeSlot[];
    wednesday: TimeSlot[];
    thursday: TimeSlot[];
    friday: TimeSlot[];
    saturday: TimeSlot[];
    sunday: TimeSlot[];
  };

  // Quick flags
  availableNow: boolean; // Available for immediate booking
  lastUpdated: Date;
}

export interface TimeSlot {
  startTime: string; // '09:00'
  endTime: string; // '17:00'
}

// Company information for Hiring Managers
export interface CompanyInfo {
  companyName?: string;
  industry?: string;
  companySize?: string; // 'Solo', '2-10', '11-50', '51-200', '200+'
  website?: string;
  description?: string;
}

export interface SkillRate {
  name: string;
  /** 0 when rateUnit is 'negotiable' (price agreed per job in chat). */
  rate: number;
  rateUnit: 'hr' | 'day' | 'project' | 'negotiable';
  yearsOfExperience: number;
}

export interface UserProfile {
  id: string;
  name: string;
  /**
   * Legal name can be changed once after account creation.
   * When `nameEditCount >= 1` or `nameLockedAt` is set, further name edits are rejected.
   */
  nameEditCount?: number;
  nameLockedAt?: Date;
  photoURL?: string;
  skills: string[];
  skillsWithRates?: SkillRate[];
  email?: string;
  subscriptionPlan?: 'free' | 'pro' | 'premier';
  premiumTier?: 'free' | 'pro' | 'premier';
  /** ISO expiry for a time-limited tier (e.g. redeemed voucher). Past = free. */
  premiumUntil?: string | null;
  /** Code of the voucher that granted the current tier (audit/traceability). */
  premiumSource?: string | null;
  /** ISO expiry of an active profile Boost — ranks the user first in discovery. */
  boostedUntil?: string | null;
  subscriptionStatus?: string;
  location: {
    lat: number;
    lng: number;
    address?: string;
    city?: string; // Added for v2 UI
  };
  rating?: number;
  responseTime?: number; // in hours
  completionRate?: number; // 0-100
  verificationTier?: 1 | 2 | 3 | 4;
  /** ID submission lifecycle (admin sets approved/rejected + may bump verificationTier). */
  identityVerificationStatus?: IdentityVerificationStatus;
  identityVerificationSubmittedAt?: Date;
  identityVerificationIdURL?: string;
  identityVerificationRejectionReason?: string;
  lastActive?: Date;
  createdAt: Date;

  /** Canonical capability flags — both true by default for new accounts */
  roles?: MarketplaceRoles;

  /** Persisted Hire (client) / Offer (worker) view */
  activeView?: ActiveView;

  // Legacy active-view mirror — read-compatible during migration; prefer activeView
  accountType?: AccountType;

  // Legacy capability mirror — read-compatible during migration; prefer roles
  type?: 'worker' | 'client' | 'both';

  // Freelancer-specific: Availability Calendar
  availabilityCalendar?: AvailabilityCalendar;

  // Legacy availability (deprecated, use availabilityCalendar instead)
  availability?: {
    availableNow: boolean;
    schedule?: { [key: string]: boolean }; // day of week
  };

  // Hiring Manager-specific: Company Info
  companyInfo?: CompanyInfo;

  // Hiring Manager stats
  totalJobsPosted?: number;
  activeJobsCount?: number;
  totalHires?: number;
  ratingAsHirer?: number; // Rating from freelancers who worked with them

  // Enhanced Profile Fields
  yearsOfExperience?: number;
  /** @deprecated Prefer workerBio / clientBio — kept as legacy mirror for older reads */
  bio?: string;
  /** @deprecated Prefer workerTagline / clientTagline — kept as legacy mirror for older reads */
  tagline?: string; // Professional headline (e.g., "20 Years Master Electrician")
  /** Worker-facing headline (Offer mode / worker profile) */
  workerTagline?: string;
  /** Worker-facing about/bio */
  workerBio?: string;
  /** Client-facing headline (Hire mode / client profile) */
  clientTagline?: string;
  /** Client-facing about/bio */
  clientBio?: string;
  /** Skills a hirer is looking for (does not overwrite worker `skills`) */
  seekingSkills?: string[];
  portfolioItems?: PortfolioItem[];
  certifications?: Certification[];
  testimonials?: Testimonial[];
  workHistory?: WorkHistory[];
  languages?: string[]; // ['Cebuano', 'Tagalog', 'English']
  serviceAreas?: string[]; // ['Cebu City', 'Mandaue', 'Lapu-Lapu']
  memberSince?: Date;

  // V2 UI Fields (for redesigned components)
  age?: number; // User's age
  accentColor?: string; // Hex color for avatar/card theming (e.g., '#12A898')
  initials?: string; // Two-letter initials for avatar fallback (e.g., 'JD')
  matchScore?: number; // Dynamic match percentage (0-100) for current user
  hourlyRate?: number; // Hourly rate in PHP
  reviewCount?: number; // Total number of reviews
  distance?: number; // Calculated distance from current user (in km)
  skill?: string; // Primary/featured skill for card display
  isAvailable?: boolean; // Quick availability flag (mirrors availability.availableNow)

  // Payment details (Freelancer)
  paymentMethods?: PaymentMethod[]; // GCash, Bank QR codes

  // Payment preferences (Hiring Manager / community hirer)
  preferredPaymentMethod?: 'gcash' | 'cash' | 'bank' | 'maya';

  /** Typical day rate in PHP (primary for workers; replaces hourly emphasis) */
  dailyRate?: number;
  /** Upper bound when `dailyRateMode` is `flexible` (Php / day). */
  dailyRateMax?: number;
  /** Fixed single rate vs min–max range shown to clients. */
  dailyRateMode?: 'fixed' | 'flexible';

  /** Freelancer: count of completed bookings/jobs (denormalized on user doc). */
  completedJobs?: number;
  /** Freelancer: lifetime earnings in PHP (denormalized; see earnings API). */
  totalEarnings?: number;

  // Pending invitations count (for notification badge)
  pendingInvitations?: number;

  // ✅ REVAMP 2026: Contact details (locked behind ₱15 unlock)
  phone?: string; // Phone number (e.g., '+639171234567')
  contactAddress?: string; // Full contact address (more detailed than location.address)

  // ✅ REVAMP 2026 Phase 2.4: Referral system
  referralCode?: string; // Human-readable code (e.g., 'HERO-ROLLY47')
  referredBy?: string; // User ID of referrer
  referralSignupBonus?: boolean; // Whether user received signup bonus from referral
  referralActionBonus?: boolean; // Whether referrer received action bonus (first booking/unlock)
  totalReferrals?: number; // Count of successful referrals
  referralCreditsEarned?: number; // Total credits earned from referrals

  /** User continued to the app without finishing ProfileSetupWizard; guards treat profile as “complete enough” for main app access */
  profileSetupDeferred?: boolean;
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

// Swipe Filters for Para Sa Iyo tab
export interface SwipeFilters {
  // Role filter - who to show (workers/freelancers or hiring managers)
  accountType?: 'freelancer' | 'hiring-manager' | 'all';

  // Quick filters (Tier 1)
  verifiedOnly: boolean;
  availableNow: boolean;
  minRating?: number; // e.g., 4.5 (show 4.5+ ratings)
  maxDistance: number; // in km

  // Advanced filters (Tier 2 - modal)
  yearsOfExperience?: { min?: number; max?: number };
  prioritySkills?: string[]; // Up to 3 priority skills
  hidePassedProfiles?: boolean; // Don't show profiles swiped left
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

// Job Posting Types for Hiring Managers
export interface JobPosting {
  id: string;
  hirerId: string; // User ID of hiring manager
  hirerName: string;
  hirerPhoto?: string;
  hirerCompany?: string;

  // Job details
  title: string;
  description: string;
  skillsRequired: string[];

  // Location and timing
  location: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
  };
  duration?: string; // "2 days", "1 week", "ongoing"
  startDate?: Date;

  // Budget
  budget: {
    min: number;
    max: number;
    currency: 'PHP';
    type: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  };

  // Requirements (optional)
  yearsOfExperienceRequired?: number;
  portfolioRequired?: boolean;
  certificationsRequired?: string[];

  // Status and metadata
  status: 'active' | 'filled' | 'expired' | 'cancelled';
  postedAt: Date;
  expiresAt?: Date;
  applicantsCount?: number;
  viewsCount?: number;

  /** Emergency Job (Pasabog) — short-lived radius broadcast */
  isEmergency?: boolean;
  broadcastRadiusKm?: number;
  urgency?: 'normal' | 'urgent' | 'emergency';

  // Hired freelancer (once filled)
  hiredFreelancerId?: string;
  completedAt?: Date;
}

/** Worker-published skill/service offering (community marketplace light). */
export interface SkillOffering {
  id: string;
  workerId: string;
  title: string;
  description: string;
  skills: string[];
  rateType: 'hourly' | 'daily' | 'fixed' | 'negotiable';
  rateMin?: number;
  rateMax?: number;
  serviceArea?: string;
  status: 'active' | 'paused';
  postedAt: Date;
  isNegotiable?: boolean;
}

export interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string; // Denormalized for easy display

  // Employer info (denormalized)
  employerId: string;
  employerName: string;
  employerPhoto?: string;
  employerPhone?: string; // Only populated after acceptance
  employerVerified?: boolean;

  // Freelancer info
  freelancerId: string;
  freelancerName: string;
  freelancerPhoto?: string;

  // Application details
  coverLetter?: string;
  proposedRate?: number;
  availableStartDate?: Date;

  // Job details (denormalized for offline access)
  location: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
  };
  budget: {
    min: number;
    max: number;
    type: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  };
  skillsRequired?: string[];

  // Status tracking
  status: 'pending' | 'viewed' | 'shortlisted' | 'accepted' | 'rejected' | 'withdrawn';
  appliedAt: any; // Firestore Timestamp
  viewedAt?: any; // When employer viewed the application
  respondedAt?: any; // When employer made final decision

  // Enhanced tracking for 40-year-old driver UX
  isRead: boolean; // Worker has read employer's response
  unreadMessages?: number; // Count of unread messages in conversation
  applicantPosition?: number; // e.g., 3 (you're #3)
  totalApplicants?: number; // e.g., 8 (out of 8 total)
  estimatedResponseTime?: number; // in hours (e.g., 4)
  rejectionReason?: string; // Employer's feedback if rejected
}

// Hiring Manager - Past Hire record
export interface PastHire {
  id: string;
  jobId: string;
  jobTitle: string;
  freelancerId: string;
  freelancerName: string;
  freelancerPhoto?: string;

  // Work details
  startDate: Date;
  endDate: Date;
  amountPaid: number;

  // Rating and feedback
  ratingFromHirer?: number; // Rating hirer gave to freelancer
  ratingFromFreelancer?: number; // Rating freelancer gave to hirer
  reviewFromHirer?: string;
  reviewFromFreelancer?: string;

  status: 'completed' | 'cancelled';
}

// Job Invitation - When hiring manager invites a freelancer
export interface JobInvitation {
  id: string;
  jobId: string;
  jobTitle: string;
  jobDescription: string;
  hirerId: string;
  hirerName: string;
  hirerPhoto?: string;
  freelancerId: string;

  // Job details
  skillsRequired: string[];
  location: {
    lat: number;
    lng: number;
    address?: string;
    city?: string;
  };
  budget: {
    min: number;
    max: number;
    currency: 'PHP';
    type: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  };
  duration?: string;
  startDate?: Date;

  // Invitation status
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  invitedAt: Date;
  respondedAt?: Date;
  message?: string; // Personal message from hirer
}

// Payment Method - For freelancers to receive payments
export interface PaymentMethod {
  type: 'gcash' | 'bank' | 'cash';
  qrCodeUrl?: string; // For GCash or Bank QR code
  accountName?: string;
  accountNumber?: string;
  bankName?: string;
}

// Transaction/Payment Record
export interface Transaction {
  id: string;
  jobId: string;
  jobTitle: string;
  hirerId: string;
  hirerName: string;
  hirerPhoto?: string;
  freelancerId: string;
  freelancerName: string;
  freelancerPhoto?: string;

  // Payment details
  amount: number;
  currency: 'PHP';
  paymentMethod: 'gcash' | 'bank' | 'cash';

  // Status tracking
  status: 'pending' | 'paid' | 'confirmed' | 'disputed';
  initiatedAt: Date;
  paidAt?: Date; // When hirer marks as paid
  confirmedAt?: Date; // When freelancer confirms receipt

  // Notes
  hirerNotes?: string; // Notes from hirer when marking as paid
  freelancerNotes?: string; // Notes from freelancer when confirming

  // For cash payments
  isCashPayment: boolean;

  /** Ledger origin — user_reported = manual amount tied to a completed booking */
  source?: 'job_post' | 'booking_snapshot' | 'user_reported';
  /** Linked Firestore booking id (when source is booking_snapshot or user_reported) */
  bookingId?: string;
  reportedBy?: 'hirer' | 'freelancer';
  reportedByUserId?: string;
  verificationStatus?: 'user_reported' | 'counterparty_verified' | 'disputed';
  verifiedByUserId?: string;
  verifiedAt?: Date;
}

// Earnings Summary for Freelancer
export interface EarningsSummary {
  totalEarnings: number;
  pendingPayments: number;
  confirmedPayments: number;
  thisMonth: number;
  thisWeek: number;
  byMonth: {
    month: string; // 'May 2026'
    earnings: number;
  }[];
  bySkill: {
    skill: string;
    earnings: number;
    jobCount: number;
  }[];
}
