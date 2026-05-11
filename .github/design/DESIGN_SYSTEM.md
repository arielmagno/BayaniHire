# BayaniHire Design System

## Quick Start for Figma

### 1. Initial Setup (15 minutes)

- [ ] Create new Figma file: "BayaniHire Matching Platform"
- [ ] Create 3 pages: "Design System", "Screens", "Prototype"
- [ ] Set up mobile frame: iPhone 14 Pro (393 x 852px) or similar

---

## Color Styles

### Primary Colors

```
Teal Primary      #16A696  (Brand - trust, professionalism)
Teal Dark         #0E7A6F  (Hover states, darker accents)
Teal Light        #4DC2B5  (Backgrounds, subtle highlights)
```

### Secondary Colors

```
Mango Yellow      #FDB913  (Optimism, energy, highlights)
Yellow Dark       #E5A611  (Hover state for yellow)
```

### Accent & Status

```
Coral Red         #FF6B6B  (Super likes, urgent CTAs)
Success Green     #51CF66  (Matches, verifications, success)
Warning Orange    #FFA94D  (Cautions, pending states)
Error Red         #FF6B6B  (Errors, alerts)
```

### Neutrals

```
Background        #F8F9FA  (Main app background)
Surface           #FFFFFF  (Cards, modals, elevated surfaces)
Border            #E9ECEF  (Subtle dividers, card borders)
Text Primary      #212529  (Main text, headings)
Text Secondary    #6C757D  (Supporting text, metadata)
Text Tertiary     #ADB5BD  (Placeholder text, disabled)
```

### Figma Setup Actions:

1. Create color styles in Figma (right sidebar → Styles → +)
2. Name format: `Primary/Teal`, `Neutral/Background`, etc.
3. Apply to rectangles to test contrast

---

## Typography

### Font Family

**Inter** (Google Fonts - free, highly legible)

- [Download Inter](https://fonts.google.com/specimen/Inter)
- Install on system for Figma access

### Text Styles

#### Headings

```
H1 - Display Large
Font: Inter Bold
Size: 32px
Line Height: 40px (125%)
Use: Page titles, major sections

H2 - Display Small
Font: Inter Bold
Size: 24px
Line Height: 32px (133%)
Use: Section headers, card titles

H3 - Heading
Font: Inter SemiBold
Size: 20px
Line Height: 28px (140%)
Use: Subsections, profile names
```

#### Body Text

```
Body Large
Font: Inter Regular
Size: 16px
Line Height: 24px (150%)
Use: Main content, descriptions

Body Regular
Font: Inter Regular
Size: 14px
Line Height: 20px (143%)
Use: Default body text

Body Small
Font: Inter Regular
Size: 12px
Line Height: 16px (133%)
Use: Captions, metadata, timestamps
```

#### Buttons & Labels

```
Button Large
Font: Inter SemiBold
Size: 16px
Line Height: 24px
Use: Primary CTAs

Button Regular
Font: Inter SemiBold
Size: 14px
Line Height: 20px
Use: Secondary buttons, tabs

Label
Font: Inter Medium
Size: 12px
Line Height: 16px
Letter Spacing: 0.5px (uppercase)
Use: Form labels, badges
```

### Figma Setup Actions:

1. Install Inter font on your system
2. Create text styles (right sidebar → Styles → +)
3. Name format: `H1/Display Large`, `Body/Regular`, etc.

---

## Spacing System

Use 4px base unit (8px grid recommended for layouts)

```
Micro:    4px   - Icon padding, tight spacing
Tiny:     8px   - Element spacing within components
Small:    12px  - Component internal padding
Base:     16px  - Default spacing between elements
Medium:   24px  - Section spacing, card padding
Large:    32px  - Major section gaps
XLarge:   48px  - Page-level spacing
XXLarge:  64px  - Hero spacing, major dividers
```

### Common Applications:

- **Card padding**: 16px (base)
- **Button padding**: 12px vertical, 24px horizontal
- **Screen margins**: 16px (mobile), 24px (tablet)
- **Section gaps**: 24px-32px

---

## Corner Radius

```
Small:    8px   - Small buttons, badges, tags
Medium:   12px  - Input fields, small cards
Large:    16px  - Cards, profile images
XLarge:   20px  - Feature cards, modals
Pill:     999px - Pill buttons, chips
Circle:   50%   - Avatar images
```

**Default for most cards**: 16px (friendly, approachable)

---

## Shadows (Elevation)

```
Shadow 1 (Low elevation - cards)
Offset: 0px, 2px
Blur: 8px
Color: #000000 at 8% opacity

Shadow 2 (Medium elevation - modals)
Offset: 0px, 4px
Blur: 16px
Color: #000000 at 12% opacity

Shadow 3 (High elevation - floating buttons)
Offset: 0px, 8px
Blur: 24px
Color: #000000 at 16% opacity
```

### Figma Setup:

Add as Effect styles (layer effects → drop shadow)

---

## Icons

**Source**: Lucide React (already in codebase)

- [Browse icons](https://lucide.dev/icons/)
- **Size**: 20px or 24px (consistent throughout app)
- **Stroke width**: 2px
- **Color**: Inherit from text color

### Common Icons to Use:

- `Heart` - Like action
- `X` - Pass action
- `Star` - Super like
- `MessageCircle` - Messaging
- `User` - Profile
- `MapPin` - Location
- `Calendar` - Availability
- `CheckCircle` - Verification
- `Zap` - Boost
- `Settings` - Settings

---

## Component Patterns

### Primary Button

- Height: 48px (tap-friendly)
- Padding: 12px vertical, 24px horizontal
- Border radius: 12px
- Background: Teal Primary (#16A696)
- Text: White, Button Large style
- Hover: Teal Dark (#0E7A6F)

### Secondary Button

- Same dimensions as Primary
- Background: White
- Border: 2px solid Teal Primary
- Text: Teal Primary, Button Large style

### Card (Profile/Listing)

- Width: Screen width - 32px margin
- Padding: 16px
- Border radius: 16px
- Shadow: Shadow 1
- Background: Surface (#FFFFFF)

### Input Field

- Height: 48px
- Padding: 12px 16px
- Border radius: 12px
- Border: 1px solid Border (#E9ECEF)
- Focus: 2px solid Teal Primary

---

## Accessibility Checklist

### Contrast Ratios (WCAG AA)

- [ ] Normal text (16px+): 4.5:1 minimum
- [ ] Large text (24px+): 3:1 minimum
- [ ] Interactive elements: 3:1 vs background

**Test with**: Figma plugin "Stark" (free contrast checker)

### Touch Targets

- [ ] All buttons/taps: minimum 44x44px
- [ ] Spacing between tappable elements: minimum 8px

### Visual Hierarchy

- [ ] Clear heading structure (don't skip levels)
- [ ] Important actions use Primary button style
- [ ] Destructive actions use Error color

---

## Getting Started Checklist

**Week 1: Foundation**

- [ ] Set up Figma file structure (3 pages)
- [ ] Create all color styles (18 colors)
- [ ] Create all text styles (12 styles)
- [ ] Add spacing, radius, shadow styles
- [ ] Build 5 base components: Button, Input, Card, Badge, IconButton
- [ ] Create component library on separate page

**Week 2-3: Screens**

- [ ] Design Authentication & Onboarding (4 screens)
- [ ] Design Core Swipe Experience (5 screens)
- [ ] Design Messaging & Matches (2 screens)
- [ ] Design Dual-Mode & Navigation (3 screens)
- [ ] Design Premium & Monetization (2 screens)
- [ ] Design Profile & Settings (2 screens)
- [ ] Design Browse All (1 screen)
- [ ] Design Bonus screens (2 screens)

**Week 3: Prototype & Test**

- [ ] Link screens with clickable hotspots
- [ ] Test full user flow: onboarding → swipe → match → message
- [ ] Run 5 user tests with low-literacy participants
- [ ] Document feedback and iterate
- [ ] Export design tokens JSON
- [ ] Get stakeholder approval

---

## Resources

### Figma Community (Inspiration)

Search for:

- "Dating app UI kit" - for swipe patterns
- "Marketplace design system" - for trust elements
- "Mobile design system" - for component patterns

### Recommended Plugins

- **Stark** - Contrast checker (free)
- **Iconify** - Access Lucide icons directly
- **Unsplash** - Stock photos for mock profiles
- **Lorem ipsum** - Generate placeholder text

### Design Inspiration

- **Tinder** - Swipe mechanics, card depth
- **Bumble** - Friendly colors, verification badges
- **Grab** (Philippines) - Local UX patterns
- **Angkas** (Philippines) - Trust signals for gig workers

---

## Next Steps

1. **Set up Figma account** (if not already)
2. **Install Inter font** from Google Fonts
3. **Create color styles** (copy hex codes above)
4. **Create text styles** (copy typography specs)
5. **Build 5 base components** as reusable library
6. **Start with Screen 1** (Splash/Welcome) - simplest to build confidence

Questions? Issues? Document them in this file as you go!
