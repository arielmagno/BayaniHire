# Radix UI Migration Cheat Sheet

Quick reference for updating BayaniHire components to Radix UI standards.

---

## 📐 **Font Size Conversions**

Replace all instances throughout the codebase:

| Old (BayaniHire) | New (Radix UI) | Radix Size | Notes |
|------------------|----------------|------------|-------|
| `text-xs` (12px) | `text-sm` (14px) | Size 2 | Labels, captions, metadata |
| `text-sm` (14px) | `text-base` (16px) | Size 3 | **Body text, inputs, buttons** |
| `text-base` (16px) | `text-lg` (18px) | Size 4 | Emphasized body text |
| `text-lg` (18px) | `text-xl` (20px) | Size 5 | Subheadings |
| `text-xl` (20px) | `text-2xl` (24px) | Size 6 | **Card titles, section headers** |
| `text-2xl` (24px) | `text-[28px]` (28px) | Size 7 | Page titles |
| `text-3xl` (30px) | `text-[35px]` (35px) | Size 8 | Large display |

**Critical Rules:**
- ✅ **Never use `text-xs` (12px)** for interactive elements
- ✅ **All inputs must be ≥16px** to prevent iOS zoom
- ✅ **All buttons must be ≥16px** for easy readability
- ✅ **Use `text-sm` (14px)** only for non-interactive labels

---

## 👆 **Touch Target Minimums**

All interactive elements must meet WCAG AAA (44px):

### **Buttons:**
```tsx
// ❌ Old (Too small - 36px)
<button className="py-2 px-4">     // 8px top + 8px bottom + 20px text = 36px
  Click Me
</button>

// ✅ New (Radix standard - 44px minimum)
<button className="py-3 px-4 min-h-[44px]">  // 12px top + 12px bottom + 20px text = 44px
  Click Me
</button>
```

### **Input Fields:**
```tsx
// ❌ Old (Too small)
<input className="py-2 px-3 text-sm" />  // 36px total

// ✅ New (Radix standard)
<input className="py-3 px-4 text-base min-h-[44px]" />  // 44px+ total
```

### **Icon Buttons:**
```tsx
// ❌ Old (Too small - 40x40)
<button className="w-10 h-10">
  <Icon className="w-5 h-5" />
</button>

// ✅ New (44x44 minimum)
<button className="w-11 h-11">  // or min-w-[44px] min-h-[44px]
  <Icon className="w-6 h-6" />
</button>
```

### **Chips/Tags:**
```tsx
// ❌ Old (Too small - 28px)
<span className="px-2 py-1 text-xs">Tag</span>

// ✅ New (44px for removable chips)
<button className="px-4 py-2.5 text-sm min-h-[44px]">
  Tag <X className="w-4 h-4" />
</button>

// ✅ New (36px for read-only chips - acceptable)
<span className="px-3 py-2 text-sm">Tag</span>
```

---

## 📦 **Spacing Updates**

Replace cramped spacing with Radix comfortable spacing:

| Context | Old | New | Token |
|---------|-----|-----|-------|
| **Form field gaps** | `space-y-3` (12px) | `space-y-5` (20px) | `comfortable` |
| **Section spacing** | `space-y-4` (16px) | `space-y-6` (24px) | `medium` |
| **Card padding** | `p-4` (16px) | `p-5` (20px) | `comfortable` |
| **Button padding (vertical)** | `py-2` (8px) | `py-3` (12px) | — |
| **Button padding (horizontal)** | `px-3` (12px) | `px-4` (16px) | `base` |
| **Input padding** | `px-3 py-2` | `px-4 py-3` | — |

**Before/After Example:**
```tsx
// ❌ Old (Cramped)
<div className="space-y-3 p-4">
  <input className="w-full px-3 py-2 text-sm" />
  <button className="px-3 py-2 text-sm">Submit</button>
</div>

// ✅ New (Comfortable)
<div className="space-y-5 p-5">
  <input className="w-full px-4 py-3 text-base min-h-[44px]" />
  <button className="px-4 py-3 text-base min-h-[44px]">Submit</button>
</div>
```

---

## 🎨 **Icon Size Updates**

Scale icons proportionally with text:

| Text Size | Old Icon | New Icon | Context |
|-----------|----------|----------|---------|
| `text-sm` (14px) | `w-3.5 h-3.5` | `w-4 h-4` | Labels |
| `text-base` (16px) | `w-4 h-4` | `w-5 h-5` | **Body, buttons** |
| `text-lg` (18px) | `w-5 h-5` | `w-5 h-5` | Emphasized text |
| `text-xl` (20px) | `w-5 h-5` | `w-6 h-6` | Subheadings |
| `text-2xl` (24px) | `w-6 h-6` | `w-6 h-6` | **Section headers** |

**Rule of thumb:** Icons should be **0.8-1.0x** the text size.

---

## 🔍 **Common Patterns**

### **Section Header:**
```tsx
// ❌ Old
<div className="px-4 py-3">
  <label className="text-sm font-bold flex items-center gap-2">
    <Icon className="w-4 h-4" />
    What do you need?
  </label>
</div>

// ✅ New
<div className="px-5 py-4">
  <label className="text-base font-bold flex items-center gap-2">
    <Icon className="w-5 h-5" />
    What do you need?
  </label>
</div>
```

### **Form Input:**
```tsx
// ❌ Old
<input
  className="w-full px-3 py-2 text-sm border rounded-xl"
  placeholder="Enter text"
/>

// ✅ New
<input
  className="w-full px-4 py-3 text-base border rounded-xl min-h-[44px]"
  placeholder="Enter text"
/>
```

### **Primary Button:**
```tsx
// ❌ Old
<button className="w-full py-3 text-sm font-bold bg-a50 text-wh rounded-xl">
  Post Job
</button>

// ✅ New
<button className="w-full py-3 text-base font-bold bg-a50 text-wh rounded-xl min-h-[44px]">
  Post Job
</button>
```

### **Dropdown/Menu Item:**
```tsx
// ❌ Old
<button className="w-full px-3 py-2 text-sm hover:bg-d5">
  Menu Item
</button>

// ✅ New
<button className="w-full px-4 py-3 text-base hover:bg-d5 min-h-[44px]">
  Menu Item
</button>
```

### **Chip/Badge:**
```tsx
// ❌ Old (Interactive - too small)
<button className="px-2 py-1 text-xs rounded-lg bg-d10">
  Remove ✕
</button>

// ✅ New (Interactive - 44px)
<button className="px-4 py-2.5 text-sm rounded-lg bg-d10 min-h-[44px]">
  Remove <X className="w-4 h-4" />
</button>

// ✅ New (Read-only - 32px OK)
<span className="px-3 py-1.5 text-sm rounded-lg bg-d10">
  Badge
</span>
```

---

## 🚫 **Common Mistakes to Avoid**

### **1. Forgetting minimum touch target:**
```tsx
// ❌ WRONG - Looks big but only 40px
<button className="py-3 text-base">Click</button>  // 12+16+12 = 40px

// ✅ CORRECT - Explicitly enforce minimum
<button className="py-3 text-base min-h-[44px]">Click</button>
```

### **2. Using text-xs for buttons/inputs:**
```tsx
// ❌ WRONG - Too small to read
<button className="text-xs">Submit</button>

// ✅ CORRECT - Minimum 14px for interactive
<button className="text-sm">Submit</button>  // or text-base (16px)
```

### **3. Inconsistent spacing:**
```tsx
// ❌ WRONG - Mix of old and new
<div className="space-y-3">  {/* Old spacing */}
  <input className="min-h-[44px]" />  {/* New height */}
</div>

// ✅ CORRECT - All updated
<div className="space-y-5">  {/* New spacing */}
  <input className="min-h-[44px]" />  {/* New height */}
</div>
```

### **4. Icons too small:**
```tsx
// ❌ WRONG - Icon lost in large text
<button className="text-base">
  <Icon className="w-3 h-3" /> Click  {/* 12px icon with 16px text */}
</button>

// ✅ CORRECT - Proportional icon
<button className="text-base">
  <Icon className="w-5 h-5" /> Click  {/* 20px icon with 16px text */}
</button>
```

---

## ✅ **Quick Audit Checklist**

For any component, check:

- [ ] **All text ≥14px** (no text-xs on interactive elements)
- [ ] **All inputs ≥16px** (prevents iOS zoom)
- [ ] **All buttons ≥16px** (easy to read)
- [ ] **All touch targets ≥44px** (add `min-h-[44px]`)
- [ ] **Form spacing ≥20px** (use `space-y-5` or `gap-5`)
- [ ] **Card padding ≥20px** (use `p-5` instead of `p-4`)
- [ ] **Icons proportional** (0.8-1.0x text size)
- [ ] **Line height 1.5x** (Radix default)

---

## 🔧 **VS Code Find & Replace**

Use these regex patterns to bulk update:

### **1. Update text-xs to text-sm:**
```
Find:    className="([^"]*)\btext-xs\b([^"]*)"
Replace: className="$1text-sm$2"
```

### **2. Update text-sm to text-base:**
```
Find:    className="([^"]*)\btext-sm\b([^"]*)"
Replace: className="$1text-base$2"
```

### **3. Add min-h-[44px] to buttons:**
```
Find:    <button className="([^"]*)"
Replace: <button className="$1 min-h-[44px]"
```

⚠️ **Warning:** Review each change manually! Some text-sm is correct for labels.

---

## 📱 **Test on Real Devices**

After making changes, test on:

- [ ] iPhone (iOS Safari) - Check for unwanted zoom
- [ ] Android phone - Check tap accuracy
- [ ] iPad/Tablet - Check spacing isn't too wide
- [ ] Desktop - Check text isn't too large

**Focus areas:**
- Input fields (tap to focus, type, no zoom)
- Small buttons (easy to tap with thumb)
- Chip removal (X button easy to hit)
- Dropdown items (easy to select)
- Form submission (smooth flow)

---

## 💡 **Pro Tips**

1. **Start with inputs** - They have the most impact on iOS zoom issues
2. **Update buttons next** - Most visible to users
3. **Test frequently** - Don't update everything at once
4. **Use Tailwind Play** - Preview changes quickly
5. **Ask for feedback** - Especially from 35-50 age group

---

**Remember:** Radix UI standards are battle-tested across thousands of production apps. Trust the system! 🚀
