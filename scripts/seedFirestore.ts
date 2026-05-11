/**
 * Seed Firestore with Mock User Profiles
 * 
 * This script populates the Firestore database with test user profiles
 * from MockData.ts so you can test matching and swiping behavior.
 * 
 * Usage:
 *   npx tsx scripts/seedFirestore.ts
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load Firebase config
const configPath = resolve(__dirname, '../firebase-applet-config.json');
const firebaseConfig = JSON.parse(readFileSync(configPath, 'utf-8'));

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Mock user profiles - simplified version for seeding
const mockProfiles = [
  {
    id: 'user_plumber_1',
    name: 'Mario Santos',
    skills: ['Plumbing', 'Pipe Installation', 'Leak Detection'],
    location: { lat: 10.3157, lng: 123.8854, address: 'Lahug, Cebu City' },
    type: 'worker',
    rating: 4.8,
    responseTime: 2,
    completionRate: 95,
    verificationTier: 3,
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
    bio: 'Experienced plumber with 15 years in residential and commercial work. Licensed and TESDA certified.',
    yearsOfExperience: 15,
    availability: { availableNow: true }
  },
  {
    id: 'user_electrician_1',
    name: 'Juan dela Cruz',
    skills: ['Electrical', 'Wiring', 'Circuit Installation'],
    location: { lat: 10.3200, lng: 123.8900, address: 'IT Park, Cebu City' },
    type: 'worker',
    rating: 4.9,
    responseTime: 1,
    completionRate: 98,
    verificationTier: 4,
    photoURL: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400',
    bio: 'Master electrician specializing in residential and commercial electrical systems. 20 years experience.',
    yearsOfExperience: 20,
    availability: { availableNow: true }
  },
  {
    id: 'user_carpenter_1',
    name: 'Pedro Reyes',
    skills: ['Carpentry', 'Furniture Making', 'Cabinet Installation'],
    location: { lat: 10.3100, lng: 123.8800, address: 'Capitol Site, Cebu City' },
    type: 'worker',
    rating: 4.7,
    responseTime: 3,
    completionRate: 92,
    verificationTier: 3,
    photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400',
    bio: 'Custom furniture maker and carpenter. Specializing in hardwood and modern designs.',
    yearsOfExperience: 12,
    availability: { availableNow: false }
  },
  {
    id: 'user_painter_1',
    name: 'Jose Garcia',
    skills: ['Painting', 'Interior Design', 'Wall Finishing'],
    location: { lat: 10.2950, lng: 123.9050, address: 'Banilad, Cebu City' },
    type: 'worker',
    rating: 4.6,
    responseTime: 4,
    completionRate: 90,
    verificationTier: 2,
    photoURL: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400',
    bio: 'Professional painter with eye for detail. Residential and commercial painting services.',
    yearsOfExperience: 8,
    availability: { availableNow: true }
  },
  {
    id: 'user_aircon_1',
    name: 'Miguel Torres',
    skills: ['Aircon Repair', 'AC Installation', 'Refrigeration'],
    location: { lat: 10.3250, lng: 123.8750, address: 'Mabolo, Cebu City' },
    type: 'worker',
    rating: 4.8,
    responseTime: 2,
    completionRate: 96,
    verificationTier: 3,
    photoURL: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400',
    bio: 'Certified aircon technician. Fast and reliable service for all AC brands.',
    yearsOfExperience: 10,
    availability: { availableNow: true }
  },
  {
    id: 'user_welder_1',
    name: 'Roberto Lim',
    skills: ['Welding', 'Metal Fabrication', 'Steel Works'],
    location: { lat: 10.3000, lng: 123.8950, address: 'Talamban, Cebu City' },
    type: 'worker',
    rating: 4.9,
    responseTime: 2,
    completionRate: 97,
    verificationTier: 4,
    photoURL: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=400',
    bio: 'Expert welder specializing in structural steel and custom metal works.',
    yearsOfExperience: 18,
    availability: { availableNow: false }
  },
  {
    id: 'user_mason_1',
    name: 'Antonio Cruz',
    skills: ['Masonry', 'Bricklaying', 'Tiling'],
    location: { lat: 10.3180, lng: 123.8820, address: 'Kasambagan, Cebu City' },
    type: 'worker',
    rating: 4.7,
    responseTime: 3,
    completionRate: 93,
    verificationTier: 3,
    photoURL: 'https://images.unsplash.com/photo-1463453091185-61582044d556?w=400',
    bio: 'Skilled mason with expertise in brickwork, concrete, and tile installation.',
    yearsOfExperience: 14,
    availability: { availableNow: true }
  },
  {
    id: 'user_gardener_1',
    name: 'Carlos Mendoza',
    skills: ['Gardening', 'Landscaping', 'Tree Trimming'],
    location: { lat: 10.3300, lng: 123.8700, address: 'Guadalupe, Cebu City' },
    type: 'worker',
    rating: 4.5,
    responseTime: 5,
    completionRate: 88,
    verificationTier: 2,
    photoURL: 'https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=400',
    bio: 'Professional gardener and landscaper. Creating beautiful outdoor spaces.',
    yearsOfExperience: 7,
    availability: { availableNow: true }
  },
  {
    id: 'user_cleaner_1',
    name: 'Maria Santos',
    skills: ['House Cleaning', 'Deep Cleaning', 'Office Cleaning'],
    location: { lat: 10.3050, lng: 123.9000, address: 'Apas, Cebu City' },
    type: 'worker',
    rating: 4.9,
    responseTime: 1,
    completionRate: 99,
    verificationTier: 3,
    photoURL: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400',
    bio: 'Reliable house cleaning services. Thorough, efficient, and trustworthy.',
    yearsOfExperience: 5,
    availability: { availableNow: true }
  },
  {
    id: 'user_driver_1',
    name: 'Rafael Bautista',
    skills: ['Driving', 'Delivery', 'Passenger Transport'],
    location: { lat: 10.3120, lng: 123.8880, address: 'Downtown, Cebu City' },
    type: 'worker',
    rating: 4.8,
    responseTime: 2,
    completionRate: 95,
    verificationTier: 3,
    photoURL: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400',
    bio: 'Professional driver with clean record. Available for hire and delivery services.',
    yearsOfExperience: 10,
    availability: { availableNow: true }
  },
  {
    id: 'user_client_1',
    name: 'Ana Reyes',
    skills: ['Plumbing', 'Electrical', 'Carpentry'], // Skills needed
    location: { lat: 10.3170, lng: 123.8840, address: 'Ramos, Cebu City' },
    type: 'client',
    photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400',
    bio: 'Looking for reliable home repair services.',
    availability: { availableNow: false }
  },
  {
    id: 'user_client_2',
    name: 'David Tan',
    skills: ['House Cleaning', 'Gardening', 'Painting'], // Skills needed
    location: { lat: 10.3220, lng: 123.8920, address: 'Busay, Cebu City' },
    type: 'client',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
    bio: 'Need help with home maintenance and garden work.',
    availability: { availableNow: false }
  }
];

async function seedFirestore() {
  console.log('🌱 Starting Firestore seeding...');
  console.log(`📦 Will create ${mockProfiles.length} user profiles`);
  
  try {
    for (const profile of mockProfiles) {
      const userRef = doc(db, 'users', profile.id);
      
      await setDoc(userRef, {
        ...profile,
        createdAt: serverTimestamp(),
        lastActive: serverTimestamp(),
      });
      
      console.log(`✅ Created profile: ${profile.name} (${profile.id})`);
    }
    
    console.log('\n🎉 Seeding complete!');
    console.log(`\n📊 Summary:`);
    console.log(`   - Total profiles: ${mockProfiles.length}`);
    console.log(`   - Workers: ${mockProfiles.filter(p => p.type === 'worker').length}`);
    console.log(`   - Clients: ${mockProfiles.filter(p => p.type === 'client').length}`);
    console.log(`\n🔥 You can now test the app with real Firestore data!`);
    console.log(`\n📍 All profiles are located around Cebu City`);
    console.log(`   - Open the app and try swiping in "Para Sa Iyo" tab`);
    console.log(`   - Check the map in "Komunidad" tab to see profile locations`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding Firestore:', error);
    process.exit(1);
  }
}

seedFirestore();
