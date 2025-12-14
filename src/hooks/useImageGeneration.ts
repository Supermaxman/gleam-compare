import { useState, useCallback, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type {
  GenerationRequest,
  GenerationResult,
  StreamingProgress,
  ComparisonSession,
  ModelConfig,
} from '../types';
import { getProvider, getModel } from '../providers/registry';
import { getProviderSettings, getModelOptions } from '../stores/settings';
import { saveSession } from '../stores/history';
import { getGlobalSettings } from '../stores/settings';

interface GenerationState {
  isGenerating: boolean;
  progress: Map<string, StreamingProgress>;
  results: Map<string, GenerationResult>;
  error: string | null;
}

export function useImageGeneration() {
  const [state, setState] = useState<GenerationState>({
    isGenerating: false,
    progress: new Map(),
    results: new Map(),
    error: null,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const generate = useCallback(
    async (
      modelIds: string[],
      request: Omit<GenerationRequest, 'modelOptions'>,
      perModelSizes?: Map<string, { width: number; height: number }>
    ): Promise<ComparisonSession | null> => {
      if (modelIds.length === 0) {
        setState(prev => ({ ...prev, error: 'No models selected' }));
        return null;
      }

      // Reset state
      setState({
        isGenerating: true,
        progress: new Map(modelIds.map(id => [id, { modelId: id, progress: 0, status: 'pending' }])),
        results: new Map(),
        error: null,
      });

      const sessionId = uuidv4();
      const results: GenerationResult[] = [];

      // Create abort controller
      abortControllerRef.current = new AbortController();

      // Generate images in parallel
      const promises = modelIds.map(async (modelId) => {
        const model = getModel(modelId);
        if (!model) {
          const errorResult: GenerationResult = {
            id: uuidv4(),
            modelId,
            providerId: 'openai', // fallback
            error: `Model ${modelId} not found`,
            generationTimeMs: 0,
            estimatedCost: 0,
            timestamp: Date.now(),
          };
          return errorResult;
        }

        const provider = getProvider(model.providerId);
        if (!provider) {
          const errorResult: GenerationResult = {
            id: uuidv4(),
            modelId,
            providerId: model.providerId,
            error: `Provider ${model.providerId} not found`,
            generationTimeMs: 0,
            estimatedCost: 0,
            timestamp: Date.now(),
          };
          return errorResult;
        }

        const providerSettings = getProviderSettings(model.providerId);
        if (!providerSettings.apiKey) {
          const errorResult: GenerationResult = {
            id: uuidv4(),
            modelId,
            providerId: model.providerId,
            error: `API key not configured for ${provider.config.name}`,
            generationTimeMs: 0,
            estimatedCost: 0,
            timestamp: Date.now(),
          };
          return errorResult;
        }

        // Get model-specific options with defaults
        const savedOptions = getModelOptions(modelId);
        const modelOptions: Record<string, string | number | boolean> = {};
        
        for (const option of model.customOptions) {
          modelOptions[option.id] = savedOptions[option.id] ?? option.default;
        }

        // Use per-model size if provided (for aspect ratio mode)
        const modelSize = perModelSizes?.get(modelId) || request.size;
        
        const fullRequest: GenerationRequest = {
          ...request,
          size: { ...modelSize, label: `${modelSize.width}×${modelSize.height}` },
          modelOptions,
        };

        const onProgress = (progress: StreamingProgress) => {
          setState(prev => {
            const newProgress = new Map(prev.progress);
            newProgress.set(modelId, progress);
            return { ...prev, progress: newProgress };
          });
        };

        try {
          const result = await provider.generateImage(
            model,
            fullRequest,
            providerSettings.apiKey,
            onProgress
          );

          setState(prev => {
            const newResults = new Map(prev.results);
            newResults.set(modelId, result);
            return { ...prev, results: newResults };
          });

          return result;
        } catch (error) {
          const errorResult: GenerationResult = {
            id: uuidv4(),
            modelId,
            providerId: model.providerId,
            error: error instanceof Error ? error.message : 'Unknown error',
            generationTimeMs: 0,
            estimatedCost: 0,
            timestamp: Date.now(),
          };
          
          setState(prev => {
            const newResults = new Map(prev.results);
            newResults.set(modelId, errorResult);
            const newProgress = new Map(prev.progress);
            newProgress.set(modelId, {
              modelId,
              progress: 0,
              status: 'error',
              message: errorResult.error,
            });
            return { ...prev, results: newResults, progress: newProgress };
          });

          return errorResult;
        }
      });

      // Wait for all to complete
      const allResults = await Promise.all(promises);
      results.push(...allResults);

      // Create session
      const globalSettings = getGlobalSettings();
      const session: ComparisonSession = {
        id: sessionId,
        timestamp: Date.now(),
        mode: request.mode,
        prompt: request.prompt,
        negativePrompt: request.negativePrompt,
        sourceImage: request.sourceImage,
        size: request.size,
        results,
        selectedModels: modelIds,
      };

      // Save to history if enabled
      if (globalSettings.autoSaveHistory) {
        try {
          await saveSession(session);
        } catch (error) {
          console.error('Failed to save session to history:', error);
        }
      }

      setState(prev => ({ ...prev, isGenerating: false }));

      return session;
    },
    []
  );

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
    setState(prev => ({ ...prev, isGenerating: false }));
  }, []);

  const reset = useCallback(() => {
    setState({
      isGenerating: false,
      progress: new Map(),
      results: new Map(),
      error: null,
    });
  }, []);

  return {
    ...state,
    generate,
    cancel,
    reset,
    progressArray: Array.from(state.progress.values()),
    resultsArray: Array.from(state.results.values()),
  };
}

export function getModelDisplayName(modelId: string): string {
  const model = getModel(modelId);
  return model?.name || modelId;
}

export function getProviderDisplayName(model: ModelConfig): string {
  const provider = getProvider(model.providerId);
  return provider?.config.name || model.providerId;
}
