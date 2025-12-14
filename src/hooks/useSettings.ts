import { useState, useEffect, useCallback } from 'react';
import type { GlobalSettings, ProviderSettings, ProviderId, ImageSize } from '../types';
import {
  getGlobalSettings,
  saveGlobalSettings,
  getAllProviderSettings,
  saveProviderSettings,
  getSelectedModels,
  saveSelectedModels,
  getModelOptions,
  saveModelOptions,
  applyTheme,
} from '../stores/settings';

export function useGlobalSettings() {
  const [settings, setSettings] = useState<GlobalSettings>(getGlobalSettings);

  const updateSettings = useCallback((updates: Partial<GlobalSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...updates };
      saveGlobalSettings(next);
      if (updates.theme) {
        applyTheme(updates.theme);
      }
      return next;
    });
  }, []);

  const setDefaultSize = useCallback((size: ImageSize) => {
    updateSettings({ defaultSize: size });
  }, [updateSettings]);

  const setTheme = useCallback((theme: 'light' | 'dark' | 'system') => {
    updateSettings({ theme });
  }, [updateSettings]);

  // Apply theme on mount
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  return {
    settings,
    updateSettings,
    setDefaultSize,
    setTheme,
  };
}

export function useProviderSettings() {
  const [settings, setSettings] = useState<Record<ProviderId, ProviderSettings>>(
    getAllProviderSettings
  );

  const updateProviderSettings = useCallback(
    (providerId: ProviderId, updates: Partial<ProviderSettings>) => {
      setSettings(prev => {
        const next = {
          ...prev,
          [providerId]: { ...prev[providerId], ...updates },
        };
        saveProviderSettings(providerId, updates);
        return next;
      });
    },
    []
  );

  const setApiKey = useCallback(
    (providerId: ProviderId, apiKey: string) => {
      updateProviderSettings(providerId, { apiKey });
    },
    [updateProviderSettings]
  );

  const toggleProvider = useCallback(
    (providerId: ProviderId, enabled: boolean) => {
      updateProviderSettings(providerId, { enabled });
    },
    [updateProviderSettings]
  );

  const isProviderEnabled = useCallback(
    (providerId: ProviderId): boolean => {
      const providerSettings = settings[providerId];
      return providerSettings.enabled && !!providerSettings.apiKey;
    },
    [settings]
  );

  return {
    settings,
    updateProviderSettings,
    setApiKey,
    toggleProvider,
    isProviderEnabled,
  };
}

export function useSelectedModels() {
  const [selectedModels, setSelectedModelsState] = useState<string[]>(getSelectedModels);

  const setSelectedModels = useCallback((models: string[]) => {
    setSelectedModelsState(models);
    saveSelectedModels(models);
  }, []);

  const toggleModel = useCallback((modelId: string) => {
    setSelectedModelsState(prev => {
      const next = prev.includes(modelId)
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId];
      saveSelectedModels(next);
      return next;
    });
  }, []);

  const isSelected = useCallback(
    (modelId: string) => selectedModels.includes(modelId),
    [selectedModels]
  );

  return {
    selectedModels,
    setSelectedModels,
    toggleModel,
    isSelected,
  };
}

export function useModelOptions(modelId: string) {
  const [options, setOptionsState] = useState<Record<string, string | number | boolean>>(() =>
    getModelOptions(modelId)
  );

  useEffect(() => {
    setOptionsState(getModelOptions(modelId));
  }, [modelId]);

  const setOptions = useCallback(
    (newOptions: Record<string, string | number | boolean>) => {
      setOptionsState(newOptions);
      saveModelOptions(modelId, newOptions);
    },
    [modelId]
  );

  const setOption = useCallback(
    (key: string, value: string | number | boolean) => {
      setOptionsState(prev => {
        const next = { ...prev, [key]: value };
        saveModelOptions(modelId, next);
        return next;
      });
    },
    [modelId]
  );

  return {
    options,
    setOptions,
    setOption,
  };
}
