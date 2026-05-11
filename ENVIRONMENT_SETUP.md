# Environment Configuration Guide

## Overview

This application uses environment variables to control features across different environments (development, staging, production).

## Required Environment Variables

### Development (.env.development)

```env
# Enable demo features for testing
VITE_DEMO_MODE=true

# Simulate all matches for UI/UX testing
VITE_MATCH_SIMULATION=true
```

### Staging (.env.staging)

```env
# Disable demo mode but enable match simulation for testing
VITE_DEMO_MODE=false
VITE_MATCH_SIMULATION=true
```

### Production (.env.production)

```env
# Production - real matching logic
VITE_DEMO_MODE=false
VITE_MATCH_SIMULATION=false
```

## Feature Flags

### VITE_DEMO_MODE

- **Purpose**: Enables demo mode with mock data
- **Default**: `false`
- **Production Value**: `false`
- **Impact**: When enabled, uses mock profiles instead of real Firestore data

### VITE_MATCH_SIMULATION

- **Purpose**: Forces all right swipes to create matches
- **Default**: `false`
- **Production Value**: `false` ⚠️ CRITICAL
- **Impact**: When enabled, every like becomes a match (bypasses mutual like logic)

## Setup Instructions

1. **Create environment files**:

   ```bash
   touch .env.development
   touch .env.production
   ```

2. **Copy appropriate configuration** from examples above

3. **Never commit** `.env` files to git:

   ```bash
   # .gitignore already includes
   .env*
   !.env.example
   ```

4. **Verify configuration**:
   ```bash
   npm run dev  # Uses .env.development
   npm run build  # Uses .env.production
   ```

## Troubleshooting

### Issue: All swipes create matches in production

**Cause**: `VITE_MATCH_SIMULATION=true` in production
**Fix**: Set to `false` and redeploy

### Issue: No matches occurring

**Cause**: Real matching requires mutual likes
**Fix**: This is expected behavior - matches only occur when both users like each other

### Issue: Environment variables not working

**Cause**: Variable name doesn't start with `VITE_`
**Fix**: All client-side variables must be prefixed with `VITE_`

## Security Notes

⚠️ **IMPORTANT**:

- Never store secrets in environment variables for client-side code
- All `VITE_` variables are exposed to the browser
- Use Firebase functions/backend for sensitive operations
- API keys should have domain restrictions enabled
