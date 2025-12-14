import type { ProviderConfig, ModelConfig, ImageProvider, ProviderId } from '../types';
import { OpenAIProvider } from './openai';
import { StabilityProvider } from './stability';
import { GeminiProvider } from './gemini';

// Provider registry for easy extensibility
const providers: Map<ProviderId, ImageProvider> = new Map();

// Register all providers
export function initializeProviders(): void {
  providers.set('openai', new OpenAIProvider());
  providers.set('stability', new StabilityProvider());
  providers.set('gemini', new GeminiProvider());
}

export function getProvider(id: ProviderId): ImageProvider | undefined {
  return providers.get(id);
}

export function getAllProviders(): ImageProvider[] {
  return Array.from(providers.values());
}

export function getAllProviderConfigs(): ProviderConfig[] {
  return getAllProviders().map(p => p.config);
}

export function getModel(modelId: string): ModelConfig | undefined {
  for (const provider of providers.values()) {
    const model = provider.config.models.find(m => m.id === modelId);
    if (model) return model;
  }
  return undefined;
}

export function getModelsForMode(mode: 'text-to-image' | 'image-to-image'): ModelConfig[] {
  const allModels: ModelConfig[] = [];
  for (const provider of providers.values()) {
    for (const model of provider.config.models) {
      if (mode === 'text-to-image' && model.supportsTextToImage) {
        allModels.push(model);
      } else if (mode === 'image-to-image' && model.supportsImageToImage) {
        allModels.push(model);
      }
    }
  }
  return allModels;
}

// Initialize on import
initializeProviders();
