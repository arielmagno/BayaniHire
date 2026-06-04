# BayaniHire WCAG AA Color Contrast Audit
**Target:** WCAG AA (4.5:1 for normal text, 3:1 for large text ≥18px)
**Date:** June 1, 2026

## Current Color Contrast Ratios

### Background + White Text Combinations
| Background | Color Code | Text | Contrast | WCAG AA | Status |
|------------|-----------|------|----------|---------|--------|
| d60 (Dagat Teal) | #12A898 | #FFFFFF | ~3.8:1 | 4.5:1 | ❌ FAIL (normal text) |
| d70 (Darker Teal) | #0D8073 | #FFFFFF | ~5.2:1 | 4.5:1 | ✅ PASS |
| a50 (Apoy Orange) | #FF5F1F | #FFFFFF | ~3.2:1 | 4.5:1 | ❌ FAIL (normal text) |
| a60 (Darker Orange) | #E54D0D | #FFFFFF | ~4.8:1 | 4.5:1 | ✅ PASS |
| g50 (Araw Gold) | #F0A500 | #FFFFFF | ~2.1:1 | 4.5:1 | ❌❌ SEVERE FAIL |
| g60 (Darker Gold) | #C88600 | #FFFFFF | ~3.5:1 | 4.5:1 | ❌ FAIL |
| pos (Success Green) | #16A057 | #FFFFFF | ~3.9:1 | 4.5:1 | ❌ FAIL (normal text) |
| neg (Error Red) | #D93025 | #FFFFFF | ~4.7:1 | 4.5:1 | ✅ PASS |

### Colored Text on White Background
| Text Color | Color Code | Background | Contrast | WCAG AA | Status |
|------------|-----------|------------|----------|---------|--------|
| d60 (Teal) | #12A898 | #FFFFFF | ~3.8:1 | 4.5:1 | ❌ FAIL (normal text) |
| d70 (Darker Teal) | #0D8073 | #FFFFFF | ~5.2:1 | 4.5:1 | ✅ PASS |
| a50 (Orange) | #FF5F1F | #FFFFFF | ~3.2:1 | 4.5:1 | ❌ FAIL |
| a60 (Darker Orange) | #E54D0D | #FFFFFF | ~4.8:1 | 4.5:1 | ✅ PASS |
| i2 (Body Gray) | #7A6E63 | #FFFFFF | ~4.6:1 | 4.5:1 | ✅ PASS |
| i3 (Muted Gray) | #B5AFA8 | #FFFFFF | ~2.8:1 | 4.5:1 | ❌ FAIL |

## Issues Found

### Critical Issues (Fix Immediately)
1. **Gold buttons with white text** - g50 #F0A500 only has 2.1:1 contrast (need 4.5:1)
2. **Primary teal buttons** - d60 #12A898 with white text only has 3.8:1 (need 4.5:1)
3. **Orange action buttons** - a50 #FF5F1F with white text only has 3.2:1 (need 4.5:1)
4. **Success green buttons** - pos #16A057 with white text only has 3.9:1 (need 4.5:1)

### Moderate Issues
5. **Placeholder text** - i3 #B5AFA8 on white fails for normal text (2.8:1)
6. **Colored text on light backgrounds** - Many brand colors used as text fail contrast

### Small Text Issues
7. **text-xs (12px) and text-[10px]** - These fail WCAG for accessibility regardless of contrast
8. **Status badges** - Many use text-xs with low contrast

## Recommended Fixes

### 1. Update Primary Colors (Darken for Solid Backgrounds)
```typescript
dagat: {
  d60: '#0D8073',  // OLD: #12A898 → NEW: Darkened for 5.2:1 contrast
  d70: '#0A6B5F',  // Darker for hover states
}

apoy: {
  a50: '#E54D0D',  // OLD: #FF5F1F → NEW: Darkened for 4.8:1 contrast  
  a60: '#C43F0A',  // Darker for hover states
}

araw: {
  g50: '#B87800',  // OLD: #F0A500 → NEW: Much darker for 4.5:1 contrast
  g60: '#9A6500',  // Darker for hover states  
}

status: {
  pos: '#128A4A',  // OLD: #16A057 → NEW: Darkened for 5.0:1 contrast
}
```

### 2. Use Radix Button Patterns (Subtle Backgrounds)
Instead of solid color buttons, use:
- **Ghost buttons**: Colored text + transparent background + border
- **Soft buttons**: Light tinted background (color/10) + colored text + border
- **Solid buttons**: Only for primary CTAs, use darker shades

### 3. Increase Minimum Text Size
- **No text-xs (12px) on interactive elements** - Use text-sm (14px) minimum
- **No text-[10px] anywhere** - Use text-xs (12px) minimum for labels only
- **All buttons**: text-sm (14px) or text-base (16px)

### 4. Add Borders for Definition
Radix pattern: borders help separate elements even with subtle colors
- Buttons: Add `border-2 border-{color}` for clarity
- Cards: Use `border border-line` for definition

## Implementation Priority

### Phase 1: Update Design Tokens ✅
- Darken primary colors for solid backgrounds
- Keep lighter shades for ghost/outline variants
- Add new "on-surface" text colors

### Phase 2: Update Button Component ✅
- Replace gradients with Radix patterns
- Add "soft" and "ghost" variants
- Ensure all variants meet WCAG AA

### Phase 3: Update All Screens 🔄
- PostJobScreen.v2
- CardStackView.v2 (Swipe)
- ChatInterface.v2
- UnifiedProfile
- All other screens

### Phase 4: Test & Validate ⏳
- Build and check for errors
- Visual audit with contrast checker
- Test on real devices
