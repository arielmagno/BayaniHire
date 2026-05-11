# Seeding Firestore with Test Data

## Overview

This script populates your Firestore database with test user profiles so you can test the matching and swiping features in BayaniHire.

## What Gets Created

The script creates **12 test profiles**:

- **10 workers** with various skills (plumber, electrician, carpenter, painter, etc.)
- **2 clients** looking for services
- All profiles are located around Cebu City with realistic coordinates
- Includes profile photos, ratings, skills, and availability status

## Usage

### Step 1: Ensure Firebase is configured

Make sure `firebase-applet-config.json` exists in the project root with your Firebase credentials.

### Step 2: Run the seed script

```bash
npm run seed
```

Or directly with tsx:

```bash
npx tsx scripts/seedFirestore.ts
```

### Step 3: Verify in Firebase Console

1. Open Firebase Console: https://console.firebase.google.com/project/bayanihire/firestore
2. Navigate to the `users` collection
3. You should see 12 user documents created

## What You Can Test After Seeding

### 1. Para Sa Iyo (For You) Tab - Card Stack Swiping

- Open the app and sign in
- Navigate to "Para Sa Iyo" tab
- You should see profile cards to swipe
- Try swiping right (like) and left (pass)
- Likes will be saved to Firestore `likes` collection

### 2. Komunidad Tab - Map View

- Navigate to "Komunidad" tab
- Click the map icon
- You should see marker pins for all workers around Cebu City
- Click on markers to view profile previews
- Green border = available now
- Gray border = offline

### 3. Matching Behavior

- When you like someone who also liked you back, a match is created
- Check the `matches` collection in Firestore
- You'll see a match notification modal

## Test Profiles

### Workers by Location:

- **Lahug** - Mario Santos (Plumber)
- **IT Park** - Juan dela Cruz (Electrician)
- **Capitol Site** - Pedro Reyes (Carpenter)
- **Banilad** - Jose Garcia (Painter)
- **Mabolo** - Miguel Torres (Aircon Repair)
- **Talamban** - Roberto Lim (Welder)
- **Kasambagan** - Antonio Cruz (Mason)
- **Guadalupe** - Carlos Mendoza (Gardener)
- **Apas** - Maria Santos (House Cleaning)
- **Downtown** - Rafael Bautista (Driver)

### Clients:

- **Ramos** - Ana Reyes (needs plumbing, electrical, carpentry)
- **Busay** - David Tan (needs cleaning, gardening, painting)

## Skill-Based Matching

The matching algorithm will show you profiles based on:

1. **Skill overlap** - Workers with skills you need (or need your skills)
2. **Distance** - Closer workers ranked higher
3. **Availability** - Available workers shown first
4. **Rating** - Highly-rated workers prioritized

## Re-seeding

You can run the seed script multiple times. It will overwrite existing profiles with the same IDs.

To clear all data and start fresh:

1. Go to Firebase Console → Firestore
2. Delete the `users` collection
3. Run `npm run seed` again

## Troubleshooting

### Error: Firebase not initialized

- Check that `firebase-applet-config.json` exists
- Verify Firebase credentials are correct

### Error: Permission denied

- Check Firestore security rules allow writes
- For testing, rules should allow authenticated writes

### No profiles showing in app

- Verify profiles were created in Firestore Console
- Check browser console for errors
- Make sure you're signed in with Google

## Next Steps

After seeding, you can:

1. Test the complete swipe and match flow
2. View profiles on the map
3. Check Firebase Console to see data persistence
4. Add more test profiles by modifying `scripts/seedFirestore.ts`

---

**Note**: This is test data for development. In production, real users will create their own profiles through onboarding.
