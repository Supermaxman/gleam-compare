/**
 * @vitest-environment node
 */
import { describe, it, expect } from 'vitest';
import { OpenAIProvider } from '../providers/openai';
import { StabilityProvider } from '../providers/stability';
import { GeminiProvider } from '../providers/gemini';
import type { GenerationRequest, StreamingProgress } from '../types';

// Get API keys from environment
const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY as string;
const STABILITY_API_KEY = import.meta.env.VITE_STABILITY_API_KEY as string;
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string;

describe('Provider API Tests', () => {
  // Basic request for testing
  const baseRequest: GenerationRequest = {
    mode: 'text-to-image',
    prompt: 'A simple red circle on a white background',
    size: { width: 1024, height: 1024, label: '1024×1024' },
    modelOptions: {},
  };

  describe('OpenAI Provider', () => {
    const provider = new OpenAIProvider();

    it('should have correct configuration', () => {
      expect(provider.config.id).toBe('openai');
      expect(provider.config.name).toBe('OpenAI');
      expect(provider.config.models.length).toBeGreaterThan(0);
    });

    it('should validate API key', async () => {
      if (!OPENAI_API_KEY) {
        console.warn('Skipping OpenAI API key validation - no key provided');
        return;
      }

      const isValid = await provider.validateApiKey(OPENAI_API_KEY);
      expect(isValid).toBe(true);
    });

    it('should reject invalid API key', async () => {
      const isValid = await provider.validateApiKey('invalid-key');
      expect(isValid).toBe(false);
    });

    it('should generate an image with GPT Image 1', async () => {
      if (!OPENAI_API_KEY) {
        console.warn('Skipping OpenAI image generation - no key provided');
        return;
      }

      const model = provider.config.models.find(m => m.id === 'gpt-image-1');
      expect(model).toBeDefined();
      if (!model) return;

      const progressUpdates: StreamingProgress[] = [];
      const onProgress = (progress: StreamingProgress) => {
        progressUpdates.push(progress);
      };

      const result = await provider.generateImage(
        model,
        { ...baseRequest, modelOptions: { quality: 'medium' } },
        OPENAI_API_KEY,
        onProgress
      );

      expect(result.error).toBeUndefined();
      expect(result.imageBase64).toBeDefined();
      expect(result.imageBase64?.length).toBeGreaterThan(0);
      expect(result.generationTimeMs).toBeGreaterThan(0);
      expect(result.estimatedCost).toBeGreaterThan(0);
      expect(progressUpdates.length).toBeGreaterThan(0);
      
      console.log(`OpenAI GPT Image 1 generation completed in ${result.generationTimeMs}ms`);
    }, 120000); // 2 minute timeout for API call
  });

  describe('Stability AI Provider', () => {
    const provider = new StabilityProvider();

    it('should have correct configuration', () => {
      expect(provider.config.id).toBe('stability');
      expect(provider.config.name).toBe('Stability AI');
      expect(provider.config.models.length).toBeGreaterThan(0);
    });

    it('should validate API key', async () => {
      if (!STABILITY_API_KEY) {
        console.warn('Skipping Stability API key validation - no key provided');
        return;
      }

      const isValid = await provider.validateApiKey(STABILITY_API_KEY);
      expect(isValid).toBe(true);
    });

    it('should reject invalid API key', async () => {
      const isValid = await provider.validateApiKey('invalid-key');
      expect(isValid).toBe(false);
    });

    it('should generate an image with SD3 Medium', async () => {
      if (!STABILITY_API_KEY) {
        console.warn('Skipping Stability image generation - no key provided');
        return;
      }

      const model = provider.config.models.find(m => m.id === 'sd3-medium');
      expect(model).toBeDefined();
      if (!model) return;

      const progressUpdates: StreamingProgress[] = [];
      const onProgress = (progress: StreamingProgress) => {
        progressUpdates.push(progress);
      };

      const result = await provider.generateImage(
        model,
        { ...baseRequest, modelOptions: { cfg_scale: 7, seed: 0 } },
        STABILITY_API_KEY,
        onProgress
      );

      expect(result.error).toBeUndefined();
      expect(result.imageBase64).toBeDefined();
      expect(result.imageBase64?.length).toBeGreaterThan(0);
      expect(result.generationTimeMs).toBeGreaterThan(0);
      expect(result.estimatedCost).toBeGreaterThan(0);
      expect(progressUpdates.length).toBeGreaterThan(0);
      
      console.log(`Stability SD3 Medium generation completed in ${result.generationTimeMs}ms`);
    }, 120000); // 2 minute timeout for API call
  });

  describe('Gemini Provider', () => {
    const provider = new GeminiProvider();

    it('should have correct configuration', () => {
      expect(provider.config.id).toBe('gemini');
      expect(provider.config.name).toBe('Google Gemini');
      expect(provider.config.models.length).toBeGreaterThan(0);
    });

    it('should validate API key', async () => {
      if (!GEMINI_API_KEY) {
        console.warn('Skipping Gemini API key validation - no key provided');
        return;
      }

      const isValid = await provider.validateApiKey(GEMINI_API_KEY);
      expect(isValid).toBe(true);
    });

    it('should reject invalid API key', async () => {
      const isValid = await provider.validateApiKey('invalid-key');
      expect(isValid).toBe(false);
    });

    it('should generate an image with Gemini 2.5 Flash', async () => {
      if (!GEMINI_API_KEY) {
        console.warn('Skipping Gemini image generation - no key provided');
        return;
      }

      const model = provider.config.models.find(m => m.id === 'gemini-2.5-flash-image');
      expect(model).toBeDefined();
      if (!model) return;

      const progressUpdates: StreamingProgress[] = [];
      const onProgress = (progress: StreamingProgress) => {
        progressUpdates.push(progress);
      };

      const result = await provider.generateImage(
        model,
        { ...baseRequest, modelOptions: { imageSize: '1K' } },
        GEMINI_API_KEY,
        onProgress
      );

      expect(result.error).toBeUndefined();
      expect(result.imageBase64).toBeDefined();
      expect(result.imageBase64?.length).toBeGreaterThan(0);
      expect(result.generationTimeMs).toBeGreaterThan(0);
      expect(result.estimatedCost).toBeGreaterThan(0);
      expect(progressUpdates.length).toBeGreaterThan(0);
      
      console.log(`Gemini 2.5 Flash generation completed in ${result.generationTimeMs}ms`);
    }, 120000); // 2 minute timeout for API call
  });
});

describe('Provider Registry', () => {
  it('should return all providers', async () => {
    const { getAllProviders, getAllProviderConfigs } = await import('../providers/registry');
    
    const providers = getAllProviders();
    expect(providers.length).toBe(3);
    
    const configs = getAllProviderConfigs();
    expect(configs.length).toBe(3);
    expect(configs.map(c => c.id)).toContain('openai');
    expect(configs.map(c => c.id)).toContain('stability');
    expect(configs.map(c => c.id)).toContain('gemini');
  });

  it('should get models by mode', async () => {
    const { getModelsForMode } = await import('../providers/registry');
    
    const textToImageModels = getModelsForMode('text-to-image');
    expect(textToImageModels.length).toBeGreaterThan(0);
    expect(textToImageModels.every(m => m.supportsTextToImage)).toBe(true);
    
    const imageToImageModels = getModelsForMode('image-to-image');
    expect(imageToImageModels.length).toBeGreaterThan(0);
    expect(imageToImageModels.every(m => m.supportsImageToImage)).toBe(true);
  });

  it('should find model by ID', async () => {
    const { getModel } = await import('../providers/registry');
    
    const gptImageModel = getModel('gpt-image-1');
    expect(gptImageModel).toBeDefined();
    expect(gptImageModel?.name).toBe('GPT Image 1');
    
    const sdModel = getModel('sd3-medium');
    expect(sdModel).toBeDefined();
    expect(sdModel?.name).toBe('Stable Diffusion 3 Medium');
    
    const geminiModel = getModel('gemini-2.5-flash-image');
    expect(geminiModel).toBeDefined();
    expect(geminiModel?.name).toBe('Gemini 2.5 Flash (Nano Banana)');
  });
});
