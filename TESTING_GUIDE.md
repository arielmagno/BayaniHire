# 🧪 BayaniHire End-to-End Testing Guide

## ✅ YES! The App is Fully Connected!

Your app is **100% wired** from onboarding through card swiping to messaging. The "demo screens" you're seeing are from the **Dev Navigation panel** - a testing tool in the bottom-right corner.

---

## 🎯 How to Test the Full Flow

### Option 1: Natural Full Onboarding Flow (Recommended)

**Step-by-step user journey:**

1. **Refresh the app** (it starts at Splash Screen by default)
2. **Hide Dev Navigation** - Click the ❌ on the dev panel (bottom-right)
3. **Go through onboarding naturally:**
   - Splash Screen → Click "Get Started"
   - Mode Selector → Choose "I'm Hiring / Client" or "I'm a Worker"
   - Purpose → Select your purpose
   - Skills → Select skills (try: Plumbing, Electrical, Carpentry)
   - Location → Enter location and set distance
   - Tutorial → See swipe tutorial → Click "Start Swiping"
   - **Card Stack** → NOW YOU'RE SWIPING! 🎉

4. **Test Card Swiping:**
   - Swipe RIGHT on a profile → Like ✅
   - Swipe LEFT → Pass ❌
   - Click Info button → See full profile
   - Click profile card → See detailed modal with tabs
   - If you get a match → See match notification!

5. **Test Navigation:**
   - Bottom nav: **Para Sa Iyo** (For You) → Card stack
   - Bottom nav: **Komunidad** → Community dashboard with filters 🆕
   - Bottom nav: **Mensahe** → See matches and chat
   - Bottom nav: **Profile** → Your profile
   - Bottom nav: **Higit Pa** → Accessibility settings 🆕

---

### Option 2: Quick Jump to Card Stack (Testing)

**Use the Dev Navigation panel:**

1. **Click 🧪 button** (bottom-right) to show Dev Nav
2. **Click "Card Stack"** in the list
3. **Start swiping immediately!**

**Then test:**

- Switch mode: **Kliyente** ↔ **Manggagawa** toggle (top-right)
- Tap **Komunidad** tab → See community dashboard with search/filters
- Tap **Higit Pa** tab → Open Accessibility Settings
- Change to **Button Mode** → Large ✅ GUSTO / ❌ SKIP buttons
- Change text size to **Large** or **Extra Large**

---

## 🗺️ Complete Screen Map

### Onboarding Flow (First-time User)

```
Splash Screen
  ↓
Mode Selector (Client/Worker)
  ↓
Purpose (What are you looking for?)
  ↓
Skills Selection (45+ skills + custom)
  ↓
Location & Distance
  ↓
Tutorial Overlay
  ↓
Card Stack (Main App!)
```

### Main App (After Onboarding)

```
┌─────────────────────────────────────┐
│         BayaniHire Header           │
│     [Kliyente ↔ Manggagawa]        │ ← Mode toggle 🆕
├─────────────────────────────────────┤
│                                     │
│        CARD STACK VIEW              │
│      (Swipe profiles here)          │
│                                     │
├─────────────────────────────────────┤
│  [Para Sa Iyo] [Komunidad] 🆕       │
│  [Mensahe] [Profile] [Higit Pa] 🆕  │
└─────────────────────────────────────┘
```

### Bottom Navigation Screens

| Tab              | Screen                 | What You Can Do                                      |
| ---------------- | ---------------------- | ---------------------------------------------------- |
| **Para Sa Iyo**  | Card Stack             | Swipe profiles, like/pass, view details              |
| **Komunidad** 🆕 | Community Dashboard    | Search, filter by skills/distance/rating, browse all |
| **Mensahe**      | Matches List → Chat    | See matches, send messages, view profiles            |
| **Profile**      | User Profile           | Edit profile, verify account, see stats              |
| **Higit Pa** 🆕  | Accessibility Settings | Text size, button mode, high contrast                |

---

## 🧪 Testing Checklist

### ✅ Onboarding Flow

- [ ] Splash screen shows BayaniHire branding
- [ ] Mode selector shows Client/Worker options
- [ ] Can select purpose (hiring, finding work, etc.)
- [ ] Can select multiple skills (minimum 1)
- [ ] Can enter location and adjust distance
- [ ] Tutorial shows swipe gestures
- [ ] Successfully reaches card stack

### ✅ Card Stack (Swiping)

- [ ] See profile cards with photos, names, skills, distance
- [ ] Swipe right → Like animation
- [ ] Swipe left → Pass animation
- [ ] Click profile → Opens detailed modal
- [ ] Info button → Opens profile modal
- [ ] X button → Pass
- [ ] Heart button → Like
- [ ] Star button → Super Like
- [ ] Match notification shows when matched

### ✅ Profile Detail Modal (New Enhanced!)

- [ ] 4 tabs visible: Overview, Portfolio, Certifications, Reviews
- [ ] Overview shows: Bio, skills, years of experience, reputation
- [ ] Portfolio tab shows work samples with photos
- [ ] Certifications tab shows badges (verified/expired)
- [ ] Reviews tab shows ratings, comments, "Would hire again %"
- [ ] Can report or block users
- [ ] Can like from modal

### ✅ Komunidad (Community Dashboard) 🆕

- [ ] Search bar works (name, skill, location)
- [ ] Filter by skills (multi-select)
- [ ] Filter by distance (1-50km slider)
- [ ] Filter by rating (Any, 3★+, 4★+, 4.5★+, 5★)
- [ ] Toggle "Available Now"
- [ ] Toggle "Verified Only"
- [ ] Switch Grid ↔ List view
- [ ] Profiles sorted by distance
- [ ] Daily limit shown: "Tingin ngayong araw: 3/10"
- [ ] Locked profiles after limit with upgrade prompt

### ✅ Mode Switching 🆕

- [ ] Toggle visible in card stack header (top-right)
- [ ] Switch between "Kliyente" (Client) and "Manggagawa" (Worker)
- [ ] Active mode highlighted in teal
- [ ] Mode persists when navigating

### ✅ Accessibility Features 🆕

- [ ] Navigate to "Higit Pa" tab → Opens settings
- [ ] Text Size: Normal/Large/Extra Large works
- [ ] Swipe Mode: Gesture vs Buttons toggles
- [ ] Large button mode shows: ✅ GUSTO / ❌ SKIP
- [ ] High contrast toggle changes appearance
- [ ] Preview shows current settings
- [ ] Settings persist in card stack

### ✅ Matches & Chat

- [ ] Matches list shows recent matches
- [ ] Can click match → Opens chat
- [ ] Chat shows message history
- [ ] Can send messages
- [ ] Can view profile from chat
- [ ] Can report/block from chat

### ✅ Upgrade/Pricing

- [ ] Daily limit modal shows after 10 likes
- [ ] "See Who Liked You" prompts upgrade
- [ ] Pricing page shows Basic/Pro/Premium tiers
- [ ] Can select monthly/yearly toggle

---

## 📊 Test Data Available

### Mock Profiles: 60 Workers

- **Locations:** 36 real addresses across Metro Cebu
  - Cebu City (central, north, south, east)
  - Mandaue City
  - Lapu-Lapu City
  - Far North suburbs
- **Skills:** Plumbing, Electrical, Carpentry, Welding, Masonry, Cleaning, Painting, etc.
- **Enriched Profiles (4 profiles):**
  - Juan Dela Cruz - Plumber (15 years, portfolios, certifications)
  - Maria Santos - Cleaner (8 years, testimonials)
  - Tomas Reyes - Electrician (20 years, extensive reviews)
  - Ricardo Silva - Carpenter (12 years, project photos)

### Distance Distribution

- 0-2km: 12 profiles (very close)
- 2-5km: 18 profiles (close)
- 5-10km: 15 profiles (moderate)
- 10-15km: 15 profiles (far)

---

## 🐛 What to Look For

### Expected Behaviors

✅ Smooth animations between screens  
✅ Profile cards load with images and data  
✅ Swipe gestures feel natural  
✅ Match notification appears instantly  
✅ Navigation between tabs works  
✅ Filters in Komunidad update results immediately  
✅ Text size changes reflect across the app

### Potential Issues to Report

❌ Profiles not loading  
❌ Swipe gestures not working  
❌ Tabs not switching  
❌ Images not displaying  
❌ Filters not applying  
❌ Text size not changing

---

## 🚀 Next Steps After Testing

Once you've tested the flow:

1. **Provide Feedback:** What feels good? What's confusing?
2. **Suggest Improvements:** Any UX issues? Missing features?
3. **Test with Real Users:** Try with someone in the 50+ age group for accessibility
4. **Iterate:** We can refine based on your feedback

---

## 💡 Pro Testing Tips

### Hide Dev Nav for Clean Testing

Click "Hide" on the dev panel to experience the app like a real user.

### Reset to Start

Refresh the browser → Goes back to Splash → Full onboarding flow

### Test Different Personas

- **As Client:** Looking for a plumber for bathroom renovation
- **As Worker:** Electrician searching for jobs in Cebu City
- **As 50+ User:** Enable Large text + Button mode

### Test Edge Cases

- **Daily Limit:** Like 10+ profiles → See limit modal
- **Empty Results:** Filter for skills + 1km distance → May show empty state
- **Lock Profiles:** View 10+ in Komunidad → See lock overlay

---

## ✅ Summary

**Your app is FULLY FUNCTIONAL end-to-end!**

Complete flow works:

```
Splash → Onboarding (5 steps) → Tutorial → Card Stack → Profile Details →
Matches → Chat → Community → Accessibility Settings
```

**Just hide the Dev Nav and start from Splash to experience it like a user would!** 🎉

---

Questions? Issues? Let me know what you find during testing!
