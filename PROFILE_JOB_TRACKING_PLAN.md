# Profile Job Tracking Integration Plan 🎯

## Overview

Integrate job tracking into UnifiedProfile with dual-mode support (Worker/Employer), elder-friendly UX, and real-time synchronization.

---

## 🎨 **Design Principles (40-Year-Old Driver UX)**

### 1. **Visual Hierarchy**

- **Extra Large Touch Targets**: 56px+ height (vs standard 48px)
- **High Contrast**: Text contrast ratio 7:1+ (WCAG AAA)
- **Generous Spacing**: 16px+ between interactive elements
- **Clear Icons**: 24px+ size, always paired with text labels

### 2. **Cognitive Load Reduction**

- **Max 5 tabs** in navigation
- **One primary action per screen** (highlighted in Apoy orange)
- **Status badges** with color + icon + text (never color alone)
- **Taglish labels** ("Mga Trabaho" not "Jobs")

### 3. **Quick Actions**

- **One-tap calling**: Direct phone link, no confirmation dialog
- **Swipe to message**: Gesture-based quick actions
- **Voice input**: Microphone icon in all text fields
- **Offline queue**: Actions saved and synced when online

---

## 📱 **Profile Tab Architecture**

```
UnifiedProfile
├── 📊 Dashboard (NEW) - Overview of everything
├── 💼 Applications (Worker Mode) - Jobs I applied to
├── 📋 My Jobs (Employer Mode) - Jobs I posted
├── 🎯 Activity (NEW) - Timeline of all actions
└── ⚙️ Settings - Account preferences
```

---

## 🔄 **Data Synchronization Flow**

### Worker Mode - Applications Tab

```typescript
// Firestore collection: job_applications
interface JobApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  employerId: string;
  employerName: string;
  employerPhoto: string;
  workerId: string;
  status: 'pending' | 'viewed' | 'shortlisted' | 'accepted' | 'rejected';
  appliedAt: Timestamp;
  viewedAt?: Timestamp;
  respondedAt?: Timestamp;
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
  };
  budget: {
    min: number;
    max: number;
    type: 'hourly' | 'daily' | 'fixed';
  };
  estimatedResponseTime?: number; // in hours
  applicantPosition?: number; // e.g., 3rd out of 12
  totalApplicants?: number;
  unreadMessages?: number;
  isRead: boolean; // Worker has read employer's response
}
```

### Employer Mode - My Jobs Tab

```typescript
// Reuse existing JobPosting type from AllJobsScreen
// Add real-time applicant count sync
```

---

## 🎨 **New Component: DashboardTab.tsx**

### Layout for Worker Mode:

```
┌─────────────────────────────────────────────┐
│  🚀 Quick Actions (56px tall buttons)       │
│  [👁️ Mga Trabaho] [💬 Messages] [🏆 Earn] │
├─────────────────────────────────────────────┤
│  ⚡ Active Applications (3 most recent)     │
│  ┌─────────────────────────────────────┐   │
│  │ ✅ VIEWED                            │   │
│  │ Plumbing - Mandaue                   │   │
│  │ 📍 2.3km • 2hrs ago                  │   │
│  │ 👥 #2 of 8 • ⏱️ ~4hr response       │   │
│  │ [📞 Call] [💬 Chat]                 │   │
│  └─────────────────────────────────────┘   │
├─────────────────────────────────────────────┤
│  📊 Your Performance This Month             │
│  • Jobs Applied: 24                         │
│  • Hired: 8 (33% success rate)              │
│  • Avg Response: 3 hours                    │
│  • Total Earned: ₱12,450                    │
├─────────────────────────────────────────────┤
│  💡 Tips to Improve                         │
│  • Add 2 more portfolio photos → +40% hire  │
│  • Complete verification → +60% visibility  │
└─────────────────────────────────────────────┘
```

### Layout for Employer Mode:

```
┌─────────────────────────────────────────────┐
│  🚀 Quick Actions (56px tall buttons)       │
│  [➕ Post Job] [💬 Messages] [📊 Insights] │
├─────────────────────────────────────────────┤
│  🔥 Active Job Posts (3 most recent)        │
│  ┌─────────────────────────────────────┐   │
│  │ 🔥 TRENDING                          │   │
│  │ Electrical Repair - Cebu             │   │
│  │ 👥 12 applicants • 📈 +5 today       │   │
│  │ ⏱️ Posted 1 day ago                  │   │
│  │ [👀 View All] [✏️ Edit]              │   │
│  └─────────────────────────────────────┘   │
├─────────────────────────────────────────────┤
│  📊 Hiring Stats This Month                 │
│  • Jobs Posted: 5                           │
│  • Successfully Hired: 3                    │
│  • Avg Time to Hire: 2.5 days               │
│  • Total Applicants: 48                     │
├─────────────────────────────────────────────┤
│  ⭐ Top 3 Applicants Across All Jobs        │
│  • Mario L. ⭐4.9 • Applied to 2 jobs       │
│  • Elena G. ⭐4.8 • 95% completion rate     │
│  • Roberto S. ⭐4.7 • Fast responder        │
└─────────────────────────────────────────────┘
```

---

## 🎨 **New Component: ApplicationsTab.tsx**

### Features:

- **Filter Pills** (same as AllJobsScreen sort pills):
  - 🟢 Active (pending + viewed)
  - ⏳ Waiting Response
  - ✅ Accepted
  - ❌ Rejected

- **Application Cards** (Extra Large for elder-friendly):

```tsx
<motion.div
  whileTap={{ scale: 0.98 }}
  className="bg-white rounded-2xl p-5 shadow-md border-2 border-line mb-4"
>
  {/* Status Badge - Top Right */}
  <div className="flex items-center justify-between mb-3">
    <div className="flex items-center gap-2">
      {/* Status with color + icon + text */}
      <div className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-pos/10">
        <CheckCircle className="w-4 h-4 text-pos" />
        <span className="text-sm font-bold text-pos">VIEWED</span>
      </div>

      {/* Unread badge */}
      {application.unreadMessages && application.unreadMessages > 0 && (
        <div className="w-6 h-6 bg-a50 rounded-full flex items-center justify-center">
          <span className="text-xs font-bold text-white">{application.unreadMessages}</span>
        </div>
      )}
    </div>

    {/* Time since applied */}
    <span className="text-xs text-i3 font-semibold">2 hrs ago</span>
  </div>

  {/* Job Title + Employer */}
  <h3 className="text-xl font-brand font-extrabold text-i0 mb-2">{application.jobTitle}</h3>
  <div className="flex items-center gap-2 mb-4">
    <Avatar src={application.employerPhoto} size={32} />
    <span className="text-sm font-semibold text-i1">{application.employerName}</span>
    <CheckCircle className="w-4 h-4 text-pos" /> {/* If verified */}
  </div>

  {/* Key Info - Large Icons */}
  <div className="grid grid-cols-2 gap-3 mb-4">
    <div className="flex items-center gap-2 bg-d5 p-3 rounded-xl">
      <MapPin className="w-5 h-5 text-d60 flex-shrink-0" />
      <div>
        <p className="text-xs text-i2">Distance</p>
        <p className="text-sm font-bold text-i0">2.3 km away</p>
      </div>
    </div>
    <div className="flex items-center gap-2 bg-g10 p-3 rounded-xl">
      <DollarSign className="w-5 h-5 text-g50 flex-shrink-0" />
      <div>
        <p className="text-xs text-i2">Budget</p>
        <p className="text-sm font-bold text-i0">₱500-800</p>
      </div>
    </div>
  </div>

  {/* Applicant Position + Response Time */}
  <div className="flex items-center gap-4 mb-4 p-3 bg-a10 rounded-xl">
    <div className="flex items-center gap-2">
      <Users className="w-5 h-5 text-a50" />
      <span className="text-sm font-semibold text-i0">You're #2 out of 8 applicants</span>
    </div>
    <div className="flex items-center gap-2">
      <Clock className="w-5 h-5 text-d60" />
      <span className="text-sm font-semibold text-i0">~4hr response</span>
    </div>
  </div>

  {/* Action Buttons - EXTRA LARGE */}
  <div className="grid grid-cols-2 gap-3">
    <button className="py-4 bg-gradient-to-r from-d60 to-d50 text-white rounded-xl font-bold text-base flex items-center justify-center gap-2 shadow-md">
      <Phone className="w-5 h-5" />
      Call Now
    </button>
    <button className="py-4 bg-white border-2 border-d60 text-d60 rounded-xl font-bold text-base flex items-center justify-center gap-2">
      <MessageSquare className="w-5 h-5" />
      Message
    </button>
  </div>
</motion.div>
```

---

## 🎨 **New Component: ActivityTab.tsx**

### Timeline UI (Instagram Stories Style):

```tsx
<div className="space-y-3">
  {activities.map((activity) => (
    <motion.div
      key={activity.id}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-start gap-3 bg-white rounded-xl p-4 shadow-sm"
    >
      {/* Icon Badge */}
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
          activity.type === 'application_sent'
            ? 'bg-d10'
            : activity.type === 'job_posted'
              ? 'bg-a10'
              : activity.type === 'hired'
                ? 'bg-pos-bg'
                : 'bg-i5'
        }`}
      >
        {activity.type === 'application_sent' && <Send className="w-6 h-6 text-d60" />}
        {activity.type === 'job_posted' && <Briefcase className="w-6 h-6 text-a50" />}
        {activity.type === 'hired' && <CheckCircle className="w-6 h-6 text-pos" />}
      </div>

      {/* Content */}
      <div className="flex-1">
        <p className="font-semibold text-base text-i0 mb-1">{activity.title}</p>
        <p className="text-sm text-i2 mb-2">{activity.description}</p>
        <span className="text-xs text-i3 font-semibold">{formatTimeAgo(activity.timestamp)}</span>
      </div>

      {/* Thumbnail */}
      {activity.thumbnail && (
        <img src={activity.thumbnail} alt="" className="w-16 h-16 rounded-lg object-cover" />
      )}
    </motion.div>
  ))}
</div>
```

---

## 🔥 **Integration Steps**

### 1. Update UnifiedProfile.tsx

Add new tabs to activeTab state:

```typescript
const [activeTab, setActiveTab] = useState<
  | 'dashboard'
  | 'about'
  | 'applications'
  | 'jobs'
  | 'activity'
  | 'portfolio'
  | 'certifications'
  | 'reviews'
>('dashboard');
```

### 2. Add Tab Navigation

```tsx
const tabs = [
  { id: 'dashboard', label: '📊 Dashboard', icon: LayoutGrid },
  ...(isFreelancer
    ? [{ id: 'applications', label: '💼 Applications', icon: Briefcase, badge: pendingCount }]
    : [{ id: 'jobs', label: '📋 My Jobs', icon: Briefcase, badge: activeJobsCount }]),
  { id: 'activity', label: '🎯 Activity', icon: Clock },
  { id: 'about', label: 'About', icon: User },
];
```

### 3. Create Firestore Listeners

```typescript
// In UnifiedProfile or parent component
useEffect(() => {
  if (!profile.id) return;

  // Listen to job applications for worker
  if (currentRole === 'freelancer') {
    const q = query(
      collection(db, 'job_applications'),
      where('workerId', '==', profile.id),
      orderBy('appliedAt', 'desc'),
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as JobApplication[];

      setApplications(apps);
    });

    return () => unsubscribe();
  }

  // Listen to job postings for employer
  if (currentRole === 'employer') {
    const q = query(
      collection(db, 'jobs'),
      where('employerId', '==', profile.id),
      orderBy('postedAt', 'desc'),
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const jobs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as JobPosting[];

      setMyJobs(jobs);
    });

    return () => unsubscribe();
  }
}, [profile.id, currentRole]);
```

---

## 🎨 **UI Consistency Audit Checklist**

### Headers

- [ ] All headers use gradient from-{color}60 via-{color}50 to-{color}60
- [ ] Emoji + text labels ("📋 Aking mga Trabaho")
- [ ] Back button: white circle with icon, top-left

### Buttons

- [ ] Primary CTA: Apoy gradient (from-a50 to-a60)
- [ ] Secondary: white bg, d60 border, d60 text
- [ ] Height: 56px minimum (elder-friendly)
- [ ] Border radius: rounded-xl (12px)

### Cards

- [ ] White background
- [ ] Shadow: shadow-md or shadow-lg
- [ ] Border: border-2 border-line or brand color at 20% opacity
- [ ] Padding: p-5 (20px)
- [ ] Rounded: rounded-2xl (16px)

### Typography

- [ ] Headings: font-brand (Bricolage Grotesque), font-extrabold
- [ ] Body: font-body (Figtree), regular or font-semibold
- [ ] Minimum size: text-base (16px) for body, text-xl (20px) for cards
- [ ] Line height: leading-relaxed

### Colors

- [ ] Dagat d60 for trust (badges, borders, icons)
- [ ] Apoy a50 for CTAs (Post Job, Apply, Call)
- [ ] Araw g50 for money/rewards
- [ ] Pos for success states
- [ ] Neg for errors/warnings

### Animations

- [ ] Page transitions: 150-200ms
- [ ] Hover: scale(0.98)
- [ ] Tap: scale(0.95)
- [ ] List items: stagger with 50ms delay

---

## 🚀 **Performance Optimizations**

### 1. Pagination

- Load 10 applications/jobs at a time
- Infinite scroll with IntersectionObserver

### 2. Caching

- Cache job/application data in localStorage
- Sync on network reconnect

### 3. Optimistic Updates

- Show status changes immediately
- Rollback on error

---

## 📱 **Accessibility Features**

### Voice Input

- Microphone icon in message/description fields
- Web Speech API integration

### Offline Mode

- Queue actions when offline
- Show "Offline" badge in header
- Sync when back online

### Large Text Mode

- Toggle in Settings for 150% text size
- Adjust all spacing proportionally

### High Contrast Mode

- Black text on white cards
- Thicker borders (3px)
- No gradients, solid colors only

---

## 🧪 **Testing Checklist**

- [ ] Worker can see all applications in real-time
- [ ] Employer can see all posted jobs + applicant counts
- [ ] Status updates sync across devices
- [ ] Notifications work for new applications/responses
- [ ] Offline mode queues actions
- [ ] Voice input works in messages
- [ ] All touch targets are 56px+ tall
- [ ] Text contrast ratio is 7:1+
- [ ] Tab navigation is simple (max 5 tabs)

---

## 📅 **Implementation Timeline**

### Phase 1 (Day 1-2): Data Layer

- Create Firestore schema for job_applications
- Add real-time listeners in UnifiedProfile
- Test data sync

### Phase 2 (Day 3-4): UI Components

- Create DashboardTab.tsx
- Create ApplicationsTab.tsx
- Create ActivityTab.tsx
- Integrate with UnifiedProfile

### Phase 3 (Day 5): Accessibility

- Add voice input
- Add offline mode
- Add large text toggle
- Test with 40-year-old user persona

### Phase 4 (Day 6): Polish

- Animations
- Error states
- Empty states
- Loading skeletons

---

## 🎯 **Success Metrics**

- **Job Application Rate**: +40% (easier to apply from profile)
- **Response Time**: -50% (one-tap calling)
- **User Satisfaction**: 4.8+ rating for profile experience
- **Accessibility Score**: 95+ on Lighthouse
- **Elder-Friendly**: 80%+ of 40+ users find it "very easy"
