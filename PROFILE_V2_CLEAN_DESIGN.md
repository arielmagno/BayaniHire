# Profile UI Update - V2 Clean Design with Account Types

## Summary
Updated UserProfile.v2.tsx to adopt the clean, sleek v1 design while integrating account-type-specific features for Freelancers and Hiring Managers.

## Key Changes

### Design Updates (v1 Style Adopted)
✅ **Simple gradient header** (no decorative patterns)
✅ **Clean white cards** with simple shadows  
✅ **Standard buttons** (using `Button` component from ui/)
✅ **Simple badges** (using `Badge` component from ui/)
✅ **Border-bottom tabs** with smooth transitions
✅ **Minimal, clean aesthetic** matching v1's design

### Account-Type Features

#### For Freelancers:
- ✅ **Availability Status** - Shows "Available Now" or "Currently Unavailable" with visual indicator
- ✅ **Manage Availability Button** - Quick access to availability calendar
- ✅ **Hourly Rate Display** - Shows rate in stats section (₱500/hour)
- ✅ **Portfolio Tab** - Grid of work photos
- ✅ **Skills & Expertise** - Showcases freelancer skills

#### For Hiring Managers:
- ✅ **Company Information** - Displays company name with icon
- ✅ **Post a Job Button** - Primary action button
- ✅ **Active Jobs Count** - Shows in stats section instead of completed jobs
- ✅ **Active Jobs Tab** - Lists current job postings (replaces Portfolio tab)
- ✅ **Mock Job Cards** - Sample job listing UI with applicants/views
- ✅ **Looking For Section** - Shows skills they're seeking

### Conditional UI Elements

**Both Account Types:**
- Account type badge (Freelancer or Hiring Manager)
- Simple account switcher link
- About tab with bio and skills
- Member since card
- Stats grid (adapts based on account type)

**Freelancer Only:**
- Availability status card
- Portfolio tab
- Hourly rate in stats

**Hiring Manager Only:**  
- Company info card
- Active jobs tab
- Active jobs count in stats
- Post job button

## Component Props

```typescript
interface UserProfileV2Props {
  user: {
    // Base fields
    id: string;
    name: string;
    age: number;
    photo: string;
    location: string;
    bio: string;
    skills: string[];
    verified: boolean;
    rating: number;
    reviewCount: number;
    completedJobs: number;
    responseTime: string;
    memberSince: string;
    portfolio: string[];
    
    // Account-type specific (optional)
    availableNow?: boolean;        // Freelancer
    hourlyRate?: number;            // Freelancer
    activeJobsCount?: number;       // Hiring Manager
    companyName?: string;           // Hiring Manager
  };
  isOwnProfile?: boolean;
  currentAccountType?: AccountType;
  onEdit?: () => void;
  onSettings?: () => void;
  onVerify?: () => void;
  onSwitchAccountType?: (type: AccountType) => void;
  onManageAvailability?: () => void;  // Freelancer
  onPostJob?: () => void;             // Hiring Manager
  onViewJobs?: () => void;            // Hiring Manager
}
```

## Files Modified

1. **src/components/screens/UserProfile.v2.tsx**
   - Complete rewrite to match v1 design
   - Added account-type conditional rendering
   - Dynamic tabs based on account type
   - Clean, simple UI components

2. **src/App.tsx**
   - Added account-type-specific fields to userProfileData
   - Added new callback props (onManageAvailability, onPostJob, onViewJobs)
   - Conditional data based on account type

## Design Principles Applied

1. **Simplicity** - No over-styled components, clean white cards
2. **Consistency** - Uses v1's color palette and spacing
3. **Clarity** - Clear visual hierarchy with proper typography
4. **Adaptability** - Smoothly adapts UI based on account type
5. **Functionality** - All account-specific features easily accessible

## Next Steps

To fully implement these features:

1. **Availability Calendar Integration**
   - Connect "Manage Availability" button to AvailabilityCalendar component
   - Update availability status in real-time

2. **Job Posting Flow**
   - Create job posting form screen
   - Connect "Post a Job" button
   - Build job listing UI

3. **Projects/Jobs Management**
   - Implement full job cards with real data
   - Add applicant management
   - View job details screen

4. **Data Integration**
   - Connect to Firestore
   - Save/load account-type-specific data
   - Real-time updates

## Testing

Test the profile by:
1. Navigate to Profile tab in app
2. Toggle between UI v1 and v2
3. Switch between Freelancer and Hiring Manager
4. Verify conditional UI elements appear/disappear
5. Check all buttons trigger correct alerts

## Screenshots Comparison

**V1 Design Elements Now in V2:**
- ✅ Simple gradient header (teal)
- ✅ White cards with subtle shadows
- ✅ Clean typography
- ✅ Standard button components
- ✅ Badge components for tags
- ✅ Minimal decorations

**New in V2:**
- ✅ Account type switching
- ✅ Conditional content
- ✅ Account-specific features
- ✅ Dynamic stats
- ✅ Adaptive tabs
