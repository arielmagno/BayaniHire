/**
 * Application configuration
 * Centralized configuration management
 */

interface AppConfig {
  features: {
    enableDemoMode: boolean;
    enableMatchSimulation: boolean;
  };
  matching: {
    cardStackSize: number;
    refreshThreshold: number;
    maxDistance: number;
    defaultDistance: number;
  };
  limits: {
    dailyLikes: {
      free: number;
      pro: number;
      premium: number;
    };
  };
}

const config: AppConfig = {
  features: {
    // Set to false in production
    enableDemoMode: import.meta.env.VITE_DEMO_MODE === 'true' || false,
    // Set to false in production - forces all matches
    enableMatchSimulation: import.meta.env.VITE_MATCH_SIMULATION === 'true' || false,
  },
  matching: {
    cardStackSize: 50,
    refreshThreshold: 3,
    maxDistance: 50,
    defaultDistance: 25,
  },
  limits: {
    dailyLikes: {
      free: 10,
      pro: 50,
      premium: -1, // unlimited
    },
  },
};

export default config;
