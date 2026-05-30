/**
 * Comprehensive Seed Script for UserProfile V2 Backend
 * Seeds all collections needed for full end-to-end testing
 *
 * Collections seeded:
 * - users (50+ profiles: freelancers + hiring managers)
 * - jobs (20+ job postings)
 * - jobInvitations (10+ pending invitations)
 * - transactions (sample payment records)
 * - reviews (testimonials and ratings)
 * - jobApplications (job applications)
 *
 * Run with: npm run seed:full
 */

import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  doc,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import { FALLBACK_SKILL_TAGS } from '../src/constants/skillTagsFallback';
import type {
  AccountType,
  JobInvitation,
  JobPosting,
  Transaction,
  UserProfile,
} from '../src/types/matching';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// Connect to Firebase Emulators
try {
  connectFirestoreEmulator(db, 'localhost', 8288);
  connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
  console.log('✅ Connected to Firebase Emulators (Firestore:8288, Auth:9099)');
} catch (error) {
  console.warn('⚠️ Could not connect to emulators (may already be connected):', error);
}

// Sign in anonymously for seeding
async function authenticateForSeeding() {
  try {
    await signInAnonymously(auth);
    console.log('✅ Authenticated anonymously for seeding');
  } catch (error) {
    console.error('❌ Failed to authenticate:', error);
    throw error;
  }
}

// Seed Data Constants
const CEBU_LOCATIONS = [
  { city: 'Cebu City', lat: 10.3157, lng: 123.8854, address: 'Cebu City, Philippines' },
  { city: 'Mandaue City', lat: 10.3236, lng: 123.9334, address: 'Mandaue City, Philippines' },
  { city: 'Lapu-Lapu City', lat: 10.3103, lng: 123.9494, address: 'Lapu-Lapu City, Philippines' },
  { city: 'Talisay City', lat: 10.2452, lng: 123.8495, address: 'Talisay City, Philippines' },
  { city: 'Minglanilla', lat: 10.2413, lng: 123.7968, address: 'Minglanilla, Cebu' },
];

const SKILLS_CATEGORIES = {
  'Construction & Trades': [
    'Carpentry',
    'Plumbing',
    'Electrical',
    'Masonry',
    'Welding',
    'Painting',
  ],
  'Home Services': ['House Cleaning', 'Aircon Cleaning', 'Appliance Repair', 'Pest Control'],
  'Personal Care': ['Hairstylist', 'Barber', 'Makeup Artist', 'Massage Therapist'],
  Transportation: ['Driver', 'Delivery Driver', 'Moving Services'],
  'Food Service': ['Cook', 'Chef', 'Catering', 'Bartender'],
  Childcare: ['Nanny', 'Babysitter', 'Tutor', 'Elderly Care'],
};

const FIRST_NAMES_MALE = [
  'Juan',
  'Pedro',
  'Antonio',
  'Jose',
  'Miguel',
  'Rafael',
  'Carlos',
  'Manuel',
  'Roberto',
  'Fernando',
  'Luis',
  'Ricardo',
  'Javier',
  'Andres',
  'Eduardo',
];

const FIRST_NAMES_FEMALE = [
  'Maria',
  'Ana',
  'Carmen',
  'Rosa',
  'Elena',
  'Teresa',
  'Sofia',
  'Isabella',
  'Lucia',
  'Gabriela',
  'Valentina',
  'Camila',
  'Paula',
  'Andrea',
  'Diana',
];

const LAST_NAMES = [
  'Garcia',
  'Rodriguez',
  'Martinez',
  'Santos',
  'Reyes',
  'Cruz',
  'Bautista',
  'Gonzales',
  'Mendoza',
  'Torres',
  'Flores',
  'Rivera',
  'Gomez',
  'Fernandez',
  'Lopez',
  'Ramos',
  'Diaz',
  'Morales',
  'Alvarez',
  'Castro',
];

const COMPANY_NAMES = [
  'Cebu Construction Co.',
  'Island Builders Inc.',
  'Metro Manila Enterprises',
  'Pacific Homes Development',
  'Crown Plaza Hotel',
  'SM Retail Group',
  'Ayala Land Properties',
  "Robinson's Mall Management",
  'BPO Solutions Inc.',
  'Tech Innovators Corp.',
  'Green Valley Farms',
  'Ocean View Resorts',
];

// Helper Functions
function getRandomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getRandomSkills(count: number = 3): string[] {
  const allSkills = Object.values(SKILLS_CATEGORIES).flat();
  const shuffled = allSkills.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

function generateName(isMale: boolean): string {
  const firstName = isMale ? getRandomItem(FIRST_NAMES_MALE) : getRandomItem(FIRST_NAMES_FEMALE);
  const lastName = getRandomItem(LAST_NAMES);
  return `${firstName} ${lastName}`;
}

function generatePhotoURL(name: string, seed: number): string {
  const initial = name[0].toUpperCase();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&seed=${seed}`;
}

function generateBio(accountType: AccountType, skills: string[]): string {
  if (accountType === 'freelancer') {
    const experience = getRandomInt(1, 15);
    return `Experienced ${skills[0]} professional with ${experience} years in the field. Dedicated to quality work and customer satisfaction. Available for projects in Cebu and nearby areas.`;
  } else {
    return `Looking for reliable professionals for various projects. Committed to fair compensation and building long-term working relationships.`;
  }
}

// Seed Functions
async function seedUsers(count: number = 50): Promise<string[]> {
  console.log(`🌱 Seeding ${count} user profiles...`);
  const userIds: string[] = [];

  for (let i = 0; i < count; i++) {
    const isMale = Math.random() > 0.5;
    const isFreelancer = i < count * 0.7; // 70% freelancers, 30% hiring managers
    const accountType: AccountType = isFreelancer ? 'freelancer' : 'hiring-manager';

    const name = generateName(isMale);
    const age = getRandomInt(22, 55);
    const location = getRandomItem(CEBU_LOCATIONS);
    const skills = isFreelancer ? getRandomSkills(getRandomInt(2, 5)) : getRandomSkills(2);
    const userId = `user_${Date.now()}_${i}`;

    const user: Partial<UserProfile> = {
      id: userId,
      name,
      age,
      photoURL: generatePhotoURL(name, i),
      location,
      skills,
      accountType,
      bio: generateBio(accountType, skills),
      verificationTier: Math.random() > 0.3 ? 2 : 1,
      rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)),
      reviewCount: getRandomInt(0, 50),
      createdAt: new Date(),
      lastActive: new Date(),
      memberSince: new Date(2024 + getRandomInt(0, 2), getRandomInt(0, 11), getRandomInt(1, 28)),
    };

    // Freelancer-specific fields
    if (isFreelancer) {
      const completedJobs = getRandomInt(0, 100);
      user.hourlyRate = getRandomInt(15, 50) * 10; // ₱150-₱500
      user.completedJobs = completedJobs;
      user.responseTime = 1; // hours (UI may show as “fast”)
      user.totalEarnings = completedJobs * getRandomInt(200, 1000);
      user.pendingInvitations = getRandomInt(0, 5);
      user.availabilityCalendar = {
        availableNow: Math.random() > 0.4,
        blockedDates: [],
        weeklySchedule: {
          monday: [{ startTime: '08:00', endTime: '17:00' }],
          tuesday: [{ startTime: '08:00', endTime: '17:00' }],
          wednesday: [{ startTime: '08:00', endTime: '17:00' }],
          thursday: [{ startTime: '08:00', endTime: '17:00' }],
          friday: [{ startTime: '08:00', endTime: '17:00' }],
          saturday: [{ startTime: '08:00', endTime: '12:00' }],
          sunday: [],
        },
        lastUpdated: new Date(),
      };
      user.isAvailable = user.availabilityCalendar.availableNow;

      // Portfolio items
      user.portfolioItems = [];
      const portfolioCount = getRandomInt(0, 5);
      for (let j = 0; j < portfolioCount; j++) {
        user.portfolioItems.push({
          id: `portfolio_${userId}_${j}`,
          skillCategory: skills[0],
          title: `${skills[0]} Project ${j + 1}`,
          description: `Completed ${skills[0].toLowerCase()} project with excellent results.`,
          images: [
            `https://picsum.photos/seed/${userId}_${j}_1/400/300`,
            `https://picsum.photos/seed/${userId}_${j}_2/400/300`,
          ],
          completedDate: new Date(2025, getRandomInt(0, 11), getRandomInt(1, 28)),
          clientName: getRandomItem(['Anonymous', generateName(true), generateName(false)]),
          projectDuration: `${getRandomInt(1, 10)} days`,
          budgetRange: '₱5,000-₱10,000',
        });
      }
    }

    // Hiring Manager-specific fields
    if (!isFreelancer) {
      user.companyInfo = {
        companyName: getRandomItem(COMPANY_NAMES),
        industry: getRandomItem(['Construction', 'Hospitality', 'Retail', 'IT/BPO', 'Real Estate']),
        companySize: getRandomItem(['2-10', '11-50', '51-200', '200+']),
      };
      user.activeJobsCount = getRandomInt(0, 5);
      user.totalJobsPosted = getRandomInt(1, 20);
      user.totalHires = getRandomInt(0, user.totalJobsPosted || 0);
    }

    await setDoc(doc(db, 'users', userId), {
      ...user,
      createdAt: serverTimestamp(),
      lastActive: serverTimestamp(),
      memberSince: Timestamp.fromDate(new Date(user.memberSince)),
    });

    userIds.push(userId);

    if ((i + 1) % 10 === 0) {
      console.log(`  ✓ Created ${i + 1}/${count} users`);
    }
  }

  console.log(`✅ Seeded ${count} users`);
  return userIds;
}

async function seedJobs(userIds: string[], count: number = 20): Promise<string[]> {
  console.log(`🌱 Seeding ${count} job postings...`);
  const jobIds: string[] = [];

  // Get hiring managers only
  const hiringManagerIds = userIds.filter((_, i) => i >= userIds.length * 0.7);

  for (let i = 0; i < count; i++) {
    const hirerId = getRandomItem(hiringManagerIds);
    const skills = getRandomSkills(getRandomInt(1, 3));
    const location = getRandomItem(CEBU_LOCATIONS);
    const budgetMin = getRandomInt(20, 40) * 10;
    const budgetMax = budgetMin + getRandomInt(10, 30) * 10;

    const statuses: JobPosting['status'][] = ['active', 'active', 'active', 'filled', 'filled'];
    const status = getRandomItem(statuses);

    const job: Omit<JobPosting, 'id'> = {
      hirerId,
      hirerName: `Hiring Manager ${i}`,
      title: `${getRandomItem(skills)} Needed`,
      description: `Looking for a skilled ${skills[0].toLowerCase()} professional for a project in ${location.city}. Must have experience and good work ethic.`,
      skillsRequired: skills,
      location,
      budget: {
        min: budgetMin,
        max: budgetMax,
        currency: 'PHP',
        type: getRandomItem(['hourly', 'fixed', 'daily']),
      },
      duration: getRandomItem(['1 day', '2-3 days', '1 week', '2 weeks', 'ongoing']),
      startDate: new Date(2026, 4, getRandomInt(15, 30)),
      status,
      postedAt: new Date(2026, 4, getRandomInt(1, 12)),
      expiresAt: new Date(2026, 5, getRandomInt(1, 30)),
      applicantsCount: getRandomInt(0, 15),
      viewsCount: getRandomInt(10, 100),
    };

    if (status === 'filled') {
      const freelancerIds = userIds.filter((_, i) => i < userIds.length * 0.7);
      job.hiredFreelancerId = getRandomItem(freelancerIds);
      job.completedAt = new Date(2026, 4, getRandomInt(1, 12));
    }

    const docRef = await addDoc(collection(db, 'jobs'), {
      ...job,
      postedAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(new Date(job.expiresAt)),
      startDate: job.startDate ? Timestamp.fromDate(new Date(job.startDate)) : null,
      completedAt: job.completedAt ? Timestamp.fromDate(new Date(job.completedAt)) : null,
    });

    jobIds.push(docRef.id);
  }

  console.log(`✅ Seeded ${count} jobs`);
  return jobIds;
}

async function seedInvitations(
  userIds: string[],
  jobIds: string[],
  count: number = 10,
): Promise<void> {
  console.log(`🌱 Seeding ${count} job invitations...`);

  const freelancerIds = userIds.filter((_, i) => i < userIds.length * 0.7);

  for (let i = 0; i < count; i++) {
    const jobId = getRandomItem(jobIds);
    const freelancerId = getRandomItem(freelancerIds);

    const invitation: Omit<JobInvitation, 'id'> = {
      jobId,
      jobTitle: `Job ${i + 1}`,
      jobDescription: 'Sample job description',
      hirerId: 'hirer_' + i,
      hirerName: `Hiring Manager ${i}`,
      freelancerId,
      skillsRequired: getRandomSkills(2),
      location: getRandomItem(CEBU_LOCATIONS),
      budget: {
        min: 3000,
        max: 5000,
        currency: 'PHP',
        type: 'fixed',
      },
      status: getRandomItem(['pending', 'pending', 'accepted', 'declined']),
      invitedAt: new Date(),
      message: `We'd like to invite you to work on this project. Please review the details and let us know if you're interested.`,
    };

    await addDoc(collection(db, 'jobInvitations'), {
      ...invitation,
      invitedAt: serverTimestamp(),
    });
  }

  console.log(`✅ Seeded ${count} job invitations`);
}

async function seedTransactions(
  userIds: string[],
  jobIds: string[],
  count: number = 15,
): Promise<void> {
  console.log(`🌱 Seeding ${count} transactions...`);

  const freelancerIds = userIds.filter((_, i) => i < userIds.length * 0.7);
  const hirerIds = userIds.filter((_, i) => i >= userIds.length * 0.7);

  for (let i = 0; i < count; i++) {
    const jobId = getRandomItem(jobIds);
    const freelancerId = getRandomItem(freelancerIds);
    const hirerId = getRandomItem(hirerIds);

    const statuses: Transaction['status'][] = ['confirmed', 'confirmed', 'paid', 'pending'];

    const transaction: Omit<Transaction, 'id'> = {
      jobId,
      jobTitle: `Job ${i + 1}`,
      hirerId,
      hirerName: `Hiring Manager ${i}`,
      freelancerId,
      freelancerName: `Freelancer ${i}`,
      amount: getRandomInt(50, 500) * 10,
      currency: 'PHP',
      paymentMethod: getRandomItem(['gcash', 'cash', 'bank']),
      status: getRandomItem(statuses),
      initiatedAt: new Date(),
      isCashPayment: false,
    };

    if (transaction.status === 'paid' || transaction.status === 'confirmed') {
      transaction.paidAt = new Date();
    }

    if (transaction.status === 'confirmed') {
      transaction.confirmedAt = new Date();
    }

    await addDoc(collection(db, 'transactions'), {
      ...transaction,
      initiatedAt: serverTimestamp(),
      paidAt: transaction.paidAt ? serverTimestamp() : null,
      confirmedAt: transaction.confirmedAt ? serverTimestamp() : null,
    });
  }

  console.log(`✅ Seeded ${count} transactions`);
}

async function seedReviews(userIds: string[], jobIds: string[], count: number = 30): Promise<void> {
  console.log(`🌱 Seeding ${count} reviews...`);

  const freelancerIds = userIds.filter((_, i) => i < userIds.length * 0.7);

  for (let i = 0; i < count; i++) {
    const revieweeId = getRandomItem(freelancerIds);
    const jobId = getRandomItem(jobIds);

    const review = {
      jobId,
      reviewerId: 'reviewer_' + i,
      revieweeId,
      clientName: `Client ${i}`,
      rating: getRandomInt(3, 5),
      comment: getRandomItem([
        'Excellent work! Very professional and completed on time.',
        'Good job overall. Would hire again.',
        'Reliable and skilled worker. Highly recommended!',
        'Great communication and quality work.',
        'Professional service and attention to detail.',
      ]),
      workType: getRandomItem(getRandomSkills(1)),
      completedDate: new Date(),
      wouldHireAgain: Math.random() > 0.2,
    };

    await addDoc(collection(db, 'reviews'), {
      ...review,
      completedDate: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  }

  console.log(`✅ Seeded ${count} reviews`);
}

async function seedAppMetadata(): Promise<void> {
  console.log('🌱 Seeding appMetadata/skillTags...');
  const ref = doc(db, 'appMetadata', 'skillTags');
  await setDoc(ref, {
    tags: [...FALLBACK_SKILL_TAGS],
    updatedAt: serverTimestamp(),
  });
  console.log('✅ appMetadata/skillTags');
}

async function seedAll() {
  console.log('🚀 Starting comprehensive data seeding...\n');

  try {
    // Authenticate first for emulator
    await authenticateForSeeding();
    await seedAppMetadata();

    const userIds = await seedUsers(50);
    const jobIds = await seedJobs(userIds, 20);
    await seedInvitations(userIds, jobIds, 10);
    await seedTransactions(userIds, jobIds, 15);
    await seedReviews(userIds, jobIds, 30);

    console.log('\n✅ All data seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`  - Users: 50 (35 freelancers, 15 hiring managers)`);
    console.log(`  - Jobs: 20`);
    console.log(`  - Invitations: 10`);
    console.log(`  - Transactions: 15`);
    console.log(`  - Reviews: 30`);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }

  process.exit(0);
}

// Run the seed script
seedAll();
