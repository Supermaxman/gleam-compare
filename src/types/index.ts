// Provider and model types

export type ProviderId = 'openai' | 'stability' | 'gemini';

export interface ProviderConfig {
  id: ProviderId;
  name: string;
  description: string;
  models: ModelConfig[];
  apiKeyEnvVar: string;
  website: string;
}

export interface ModelConfig {
  id: string;
  name: string;
  providerId: ProviderId;
  supportsTextToImage: boolean;
  supportsImageToImage: boolean;
  supportsStreaming: boolean;
  supportedSizes: ImageSize[];
  defaultSize: ImageSize;
  customOptions: ModelOption[];
  pricing: ModelPricing;
}

export interface ModelOption {
  id: string;
  name: string;
  type: 'select' | 'number' | 'boolean' | 'text';
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
  default: string | number | boolean;
  description: string;
}

export interface ModelPricing {
  perImage: number;
  currency: string;
  unit: string;
  note?: string;
}

export interface ImageSize {
  width: number;
  height: number;
  label: string;
}

// Generation request types

export type GenerationMode = 'text-to-image' | 'image-to-image';

export interface GenerationRequest {
  mode: GenerationMode;
  prompt: string;
  negativePrompt?: string;
  size: ImageSize;
  sourceImage?: string; // base64 for image-to-image (with data URL prefix)
  sourceImageBase64?: string; // base64 for image-to-image (raw base64, no prefix)
  mask?: string; // base64 for inpainting
  modelOptions: Record<string, string | number | boolean>;
}

export interface ErrorDetails {
  code?: number | string;
  status?: string;
  message: string;
  rawResponse?: unknown;
}

export interface GenerationResult {
  id: string;
  modelId: string;
  providerId: ProviderId;
  imageUrl?: string;
  imageBase64?: string;
  error?: string;
  errorDetails?: ErrorDetails;
  generationTimeMs: number;
  estimatedCost: number;
  revisedPrompt?: string;
  timestamp: number;
  // Image dimensions
  imageWidth?: number;
  imageHeight?: number;
  // Token usage (for models with token-based pricing)
  inputTokens?: number;
  outputTokens?: number;
  // Model options used for generation
  modelOptions?: Record<string, string | number | boolean>;
}

export interface StreamingProgress {
  modelId: string;
  progress: number; // 0-100
  status: 'pending' | 'generating' | 'complete' | 'error';
  message?: string;
  partialImageBase64?: string; // For streaming models like gpt-image-1
}

// Settings types

export interface ProviderSettings {
  providerId: ProviderId;
  apiKey: string;
  enabled: boolean;
  customPricing?: Record<string, number>;
}

export interface GlobalSettings {
  defaultSize: ImageSize;
  theme: 'light' | 'dark' | 'system';
  autoSaveHistory: boolean;
  maxHistoryItems: number;
}

// History types

export interface ComparisonSession {
  id: string;
  timestamp: number;
  mode: GenerationMode;
  prompt: string;
  negativePrompt?: string;
  sourceImage?: string;
  size: ImageSize;
  results: GenerationResult[];
  selectedModels: string[];
}

// Provider interface

export interface ImageProvider {
  config: ProviderConfig;
  
  generateImage(
    model: ModelConfig,
    request: GenerationRequest,
    apiKey: string,
    onProgress?: (progress: StreamingProgress) => void
  ): Promise<GenerationResult>;
  
  validateApiKey(apiKey: string): Promise<boolean>;
}
