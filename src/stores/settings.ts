import type { ProviderSettings, GlobalSettings, ImageSize, ProviderId } from '../types';

const SETTINGS_KEY = 'gleam-compare-settings';
const PROVIDER_SETTINGS_KEY = 'gleam-compare-provider-settings';

// Default settings
const defaultGlobalSettings: GlobalSettings = {
  defaultSize: { width: 1024, height: 1024, label: '1024×1024' },
  theme: 'dark',
  autoSaveHistory: true,
  maxHistoryItems: 100,
};

const defaultProviderSettings: Record<ProviderId, ProviderSettings> = {
  openai: {
    providerId: 'openai',
    apiKey: '',
    enabled: true,
    customPricing: {},
  },
  stability: {
    providerId: 'stability',
    apiKey: '',
    enabled: true,
    customPricing: {},
  },
  gemini: {
    providerId: 'gemini',
    apiKey: '',
    enabled: true,
    customPricing: {},
  },
};

// Initialize from env vars if available
function getEnvApiKey(providerId: ProviderId): string {
  const envVars: Record<ProviderId, string> = {
    openai: 'VITE_OPENAI_API_KEY',
    stability: 'VITE_STABILITY_API_KEY',
    gemini: 'VITE_GEMINI_API_KEY',
  };
  
  const envVar = envVars[providerId];
  const env = import.meta.env as Record<string, string | undefined>;
  return env[envVar] || '';
}

// Global settings
export function getGlobalSettings(): GlobalSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      return { ...defaultGlobalSettings, ...JSON.parse(stored) } as GlobalSettings;
    }
  } catch {
    // Use defaults
  }
  return { ...defaultGlobalSettings };
}

export function saveGlobalSettings(settings: Partial<GlobalSettings>): void {
  const current = getGlobalSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
}

export function setDefaultSize(size: ImageSize): void {
  saveGlobalSettings({ defaultSize: size });
}

export function setTheme(theme: 'light' | 'dark' | 'system'): void {
  saveGlobalSettings({ theme });
  applyTheme(theme);
}

export function applyTheme(_theme?: 'light' | 'dark' | 'system'): void {
  // Always use dark mode
  document.documentElement.classList.add('dark');
}

// Provider settings
export function getProviderSettings(providerId: ProviderId): ProviderSettings {
  try {
    const stored = localStorage.getItem(PROVIDER_SETTINGS_KEY);
    if (stored) {
      const allSettings = JSON.parse(stored) as Record<ProviderId, ProviderSettings>;
      if (allSettings[providerId]) {
        return allSettings[providerId];
      }
    }
  } catch {
    // Use defaults
  }
  
  // Try to get API key from env
  const envKey = getEnvApiKey(providerId);
  const settings = { ...defaultProviderSettings[providerId] };
  if (envKey) {
    settings.apiKey = envKey;
  }
  
  return settings;
}

export function getAllProviderSettings(): Record<ProviderId, ProviderSettings> {
  try {
    const stored = localStorage.getItem(PROVIDER_SETTINGS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Record<ProviderId, ProviderSettings>;
      // Merge with defaults and env vars
      const result: Record<ProviderId, ProviderSettings> = { ...defaultProviderSettings };
      for (const key of Object.keys(result) as ProviderId[]) {
        if (parsed[key]) {
          result[key] = parsed[key];
        }
        // If no API key stored, try env
        if (!result[key].apiKey) {
          result[key].apiKey = getEnvApiKey(key);
        }
      }
      return result;
    }
  } catch {
    // Use defaults
  }
  
  // Initialize with env vars
  const result: Record<ProviderId, ProviderSettings> = { ...defaultProviderSettings };
  for (const key of Object.keys(result) as ProviderId[]) {
    result[key] = { ...result[key], apiKey: getEnvApiKey(key) };
  }
  return result;
}

export function saveProviderSettings(providerId: ProviderId, settings: Partial<ProviderSettings>): void {
  const all = getAllProviderSettings();
  all[providerId] = { ...all[providerId], ...settings };
  localStorage.setItem(PROVIDER_SETTINGS_KEY, JSON.stringify(all));
}

export function setApiKey(providerId: ProviderId, apiKey: string): void {
  saveProviderSettings(providerId, { apiKey });
}

export function isProviderEnabled(providerId: ProviderId): boolean {
  const settings = getProviderSettings(providerId);
  return settings.enabled && !!settings.apiKey;
}

// Selected models storage
const SELECTED_MODELS_KEY = 'gleam-compare-selected-models';

export function getSelectedModels(): string[] {
  try {
    const stored = localStorage.getItem(SELECTED_MODELS_KEY);
    if (stored) {
      return JSON.parse(stored) as string[];
    }
  } catch {
    // Use defaults
  }
  return ['gpt-image-1', 'sd3-medium', 'gemini-2.5-flash-image'];
}

export function saveSelectedModels(models: string[]): void {
  localStorage.setItem(SELECTED_MODELS_KEY, JSON.stringify(models));
}

// Model options storage
const MODEL_OPTIONS_KEY = 'gleam-compare-model-options';

export function getModelOptions(modelId: string): Record<string, string | number | boolean> {
  try {
    const stored = localStorage.getItem(MODEL_OPTIONS_KEY);
    if (stored) {
      const all = JSON.parse(stored) as Record<string, Record<string, string | number | boolean>>;
      return all[modelId] || {};
    }
  } catch {
    // Use defaults
  }
  return {};
}

export function saveModelOptions(modelId: string, options: Record<string, string | number | boolean>): void {
  try {
    const stored = localStorage.getItem(MODEL_OPTIONS_KEY);
    const all = stored ? JSON.parse(stored) as Record<string, Record<string, string | number | boolean>> : {};
    all[modelId] = options;
    localStorage.setItem(MODEL_OPTIONS_KEY, JSON.stringify(all));
  } catch {
    // Ignore
  }
}
