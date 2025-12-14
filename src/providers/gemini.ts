import type {
  ImageProvider,
  ProviderConfig,
  ModelConfig,
  GenerationRequest,
  GenerationResult,
  StreamingProgress,
  ErrorDetails,
} from '../types';
import { GoogleGenAI } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';

// Pricing info from Google AI Studio
// gemini-2.5-flash-image: $0.30/1M input, $30/1M output (1290 tokens/image = $0.039/image)
// gemini-3-pro-image-preview: $2/1M input, $120/1M output (1120 tokens for 1K/2K = $0.134, 2000 tokens for 4K = $0.24)
const GEMINI_PRICING = {
  'gemini-2.5-flash-image': {
    inputPerMillion: 0.30,
    outputPerMillion: 30.0,
    imageOutputTokens: 1290,
    perImageCost: 0.039,
  },
  'gemini-3-pro-image-preview': {
    inputPerMillion: 2.0,
    outputPerMillion: 120.0,
    imageOutputTokens1K2K: 1120,
    imageOutputTokens4K: 2000,
    perImageCost1K2K: 0.134,
    perImageCost4K: 0.24,
  },
};

export class GeminiProvider implements ImageProvider {
  config: ProviderConfig = {
    id: 'gemini',
    name: 'Google Gemini',
    description: 'Gemini models with native image generation',
    website: 'https://ai.google.dev',
    apiKeyEnvVar: 'VITE_GEMINI_API_KEY',
    models: [
      {
        id: 'gemini-2.5-flash-image',
        name: 'Gemini 2.5 Flash Image (Nano Banana)',
        providerId: 'gemini',
        supportsTextToImage: true,
        supportsImageToImage: true,
        supportsStreaming: false,
        supportedSizes: [
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1248, height: 832, label: '1248×832 (3:2)' },
          { width: 832, height: 1248, label: '832×1248 (2:3)' },
          { width: 1184, height: 864, label: '1184×864 (4:3)' },
          { width: 864, height: 1184, label: '864×1184 (3:4)' },
          { width: 1152, height: 896, label: '1152×896 (5:4)' },
          { width: 896, height: 1152, label: '896×1152 (4:5)' },
          { width: 1344, height: 768, label: '1344×768 (16:9)' },
          { width: 768, height: 1344, label: '768×1344 (9:16)' },
          { width: 1536, height: 672, label: '1536×672 (21:9)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [],
        pricing: {
          perImage: 0.039,
          currency: 'USD',
          unit: 'per image',
          note: '$0.30/1M input tokens, $30/1M output tokens. 1290 tokens/image = $0.039',
        },
      },
      {
        id: 'gemini-3-pro-image-preview',
        name: 'Gemini 3 Pro Image (Nano Banana Pro)',
        providerId: 'gemini',
        supportsTextToImage: true,
        supportsImageToImage: true,
        supportsStreaming: false,
        supportedSizes: [
          // 1K resolution (~1MP)
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1264, height: 848, label: '1264×848 (3:2)' },
          { width: 848, height: 1264, label: '848×1264 (2:3)' },
          { width: 1200, height: 896, label: '1200×896 (4:3)' },
          { width: 896, height: 1200, label: '896×1200 (3:4)' },
          { width: 1152, height: 928, label: '1152×928 (5:4)' },
          { width: 928, height: 1152, label: '928×1152 (4:5)' },
          { width: 1376, height: 768, label: '1376×768 (16:9)' },
          { width: 768, height: 1376, label: '768×1376 (9:16)' },
          { width: 1584, height: 672, label: '1584×672 (21:9)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        // No custom options - imageSize is auto-determined from resolution
        customOptions: [],
        pricing: {
          perImage: 0.134,
          currency: 'USD',
          unit: 'per image (1K/2K)',
          note: '$2/1M input, $120/1M output. Quality tier auto-determined: 1K/2K (~$0.134), 4K (~$0.24)',
        },
      },
    ],
  };

  private createClient(apiKey: string): GoogleGenAI {
    return new GoogleGenAI({ apiKey });
  }

  async generateImage(
    model: ModelConfig,
    request: GenerationRequest,
    apiKey: string,
    onProgress?: (progress: StreamingProgress) => void
  ): Promise<GenerationResult> {
    const startTime = Date.now();
    const resultId = uuidv4();

    try {
      onProgress?.({
        modelId: model.id,
        progress: 10,
        status: 'generating',
        message: 'Starting generation...',
      });

      const client = this.createClient(apiKey);
      const aspectRatio = this.getAspectRatio(request.size.width, request.size.height);

      onProgress?.({
        modelId: model.id,
        progress: 30,
        status: 'generating',
        message: 'Sending request to Gemini...',
      });

      // Build contents based on mode - following official SDK docs exactly
      let contents: string | Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
      
      if (request.mode === 'image-to-image' && request.sourceImage) {
        // For image-to-image, include both text prompt and image data
        const base64Data = request.sourceImage.replace(/^data:image\/\w+;base64,/, '');
        contents = [
          { text: request.prompt },
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Data,
            },
          },
        ];
      } else {
        // Text-to-image - just use the prompt string
        contents = request.prompt;
      }

      // Build config - only add imageSize for gemini-3-pro-image-preview
      const config: {
        responseModalities?: string[];
        imageConfig?: { aspectRatio: string; imageSize?: string };
      } = {};

      // Auto-determine quality tier based on megapixels
      const megapixels = (request.size.width * request.size.height) / 1_000_000;
      let imageSize: '1K' | '2K' | '4K' = '1K';
      if (megapixels >= 4) {
        imageSize = '4K';
      } else if (megapixels >= 2) {
        imageSize = '2K';
      }

      if (model.id === 'gemini-3-pro-image-preview') {
        config.responseModalities = ['TEXT', 'IMAGE'];
        config.imageConfig = { aspectRatio, imageSize };
      } else {
        // gemini-2.5-flash-image doesn't support imageSize parameter
        config.imageConfig = { aspectRatio };
      }

      const response = await client.models.generateContent({
        model: model.id,
        contents,
        config,
      });

      onProgress?.({
        modelId: model.id,
        progress: 70,
        status: 'generating',
        message: 'Processing response...',
      });

      // Extract the image from the response
      const imageBase64 = this.extractImageFromResponse(response);
      if (!imageBase64) {
        throw new Error('No image generated in response');
      }

      // Extract token usage and calculate cost
      const { inputTokens, outputTokens, cost } = this.extractUsageAndCost(
        response, 
        model.id, 
        model.id === 'gemini-3-pro-image-preview' ? imageSize : undefined
      );

      onProgress?.({
        modelId: model.id,
        progress: 100,
        status: 'complete',
        message: 'Complete!',
      });

      const generationTimeMs = Date.now() - startTime;

      // Collect used options - show auto-determined quality tier
      const usedOptions: Record<string, string | number | boolean> = {};
      if (model.id === 'gemini-3-pro-image-preview') {
        usedOptions.qualityTier = imageSize;
        usedOptions.megapixels = Math.round(megapixels * 100) / 100;
      }

      return {
        id: resultId,
        modelId: model.id,
        providerId: 'gemini',
        imageBase64,
        generationTimeMs,
        estimatedCost: cost,
        timestamp: Date.now(),
        imageWidth: request.size.width,
        imageHeight: request.size.height,
        inputTokens,
        outputTokens,
        modelOptions: Object.keys(usedOptions).length > 0 ? usedOptions : undefined,
      };
    } catch (error) {
      const errorDetails = this.parseError(error);
      
      onProgress?.({
        modelId: model.id,
        progress: 0,
        status: 'error',
        message: errorDetails.message,
      });

      return {
        id: resultId,
        modelId: model.id,
        providerId: 'gemini',
        error: errorDetails.message,
        errorDetails,
        generationTimeMs: Date.now() - startTime,
        estimatedCost: 0,
        timestamp: Date.now(),
      };
    }
  }

  private parseError(error: unknown): ErrorDetails {
    // Try to extract structured error info from various error formats
    if (error && typeof error === 'object') {
      const errObj = error as Record<string, unknown>;
      
      // Check for Google API error structure
      if (errObj.error && typeof errObj.error === 'object') {
        const apiError = errObj.error as Record<string, unknown>;
        return {
          code: apiError.code as number | string,
          status: apiError.status as string,
          message: (apiError.message as string) || 'Unknown API error',
          rawResponse: error,
        };
      }
      
      // Check for error with message property
      if ('message' in errObj) {
        // Try to parse JSON from the message if it's a string containing JSON
        const message = errObj.message as string;
        try {
          const parsed = JSON.parse(message);
          if (parsed.error) {
            return {
              code: parsed.error.code,
              status: parsed.error.status,
              message: parsed.error.message || message,
              rawResponse: parsed,
            };
          }
        } catch {
          // Not JSON, use as-is
        }
        
        return {
          code: errObj.code as number | string,
          status: errObj.status as string,
          message,
          rawResponse: error,
        };
      }
      
      // Check for response body with error
      if ('response' in errObj && errObj.response && typeof errObj.response === 'object') {
        const resp = errObj.response as Record<string, unknown>;
        if (resp.body) {
          try {
            const body = typeof resp.body === 'string' ? JSON.parse(resp.body) : resp.body;
            if (body.error) {
              return {
                code: body.error.code,
                status: body.error.status,
                message: body.error.message || 'API Error',
                rawResponse: body,
              };
            }
          } catch {
            // Ignore parse errors
          }
        }
      }
    }
    
    // Fallback for Error instances
    if (error instanceof Error) {
      // Try to extract JSON from error message
      try {
        const match = error.message.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed.error || parsed.code) {
            return {
              code: parsed.error?.code || parsed.code,
              status: parsed.error?.status || parsed.status,
              message: parsed.error?.message || parsed.message || error.message,
              rawResponse: parsed,
            };
          }
        }
      } catch {
        // Not JSON
      }
      
      return {
        message: error.message,
        rawResponse: { name: error.name, message: error.message, stack: error.stack },
      };
    }
    
    return {
      message: String(error),
      rawResponse: error,
    };
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      const client = this.createClient(apiKey);
      // Try to list models to validate the key
      await client.models.list();
      return true;
    } catch {
      return false;
    }
  }

  private extractImageFromResponse(response: unknown): string | null {
    // Navigate through the response structure to find the image
    const typedResponse = response as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            inlineData?: {
              mimeType?: string;
              data?: string;
            };
          }>;
        };
      }>;
    };

    const candidates = typedResponse.candidates;
    if (!candidates || candidates.length === 0) {
      return null;
    }

    const content = candidates[0].content;
    if (!content || !content.parts) {
      return null;
    }

    // Find the first part with inlineData containing image data
    for (const part of content.parts) {
      if (part.inlineData?.data) {
        return part.inlineData.data;
      }
    }

    return null;
  }

  private extractUsageAndCost(
    response: unknown,
    modelId: string,
    imageSize?: string
  ): { inputTokens: number; outputTokens: number; cost: number } {
    // Try to extract usage metadata from response
    const typedResponse = response as {
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };

    const usage = typedResponse.usageMetadata;
    const inputTokens = usage?.promptTokenCount || 0;
    const outputTokens = usage?.candidatesTokenCount || 0;

    // Calculate cost based on model
    let cost = 0;

    if (modelId === 'gemini-2.5-flash-image') {
      const pricing = GEMINI_PRICING['gemini-2.5-flash-image'];
      if (inputTokens > 0 || outputTokens > 0) {
        const inputCost = (inputTokens / 1_000_000) * pricing.inputPerMillion;
        const outputCost = (outputTokens / 1_000_000) * pricing.outputPerMillion;
        cost = inputCost + outputCost;
      } else {
        // Use flat per-image cost
        cost = pricing.perImageCost;
      }
    } else if (modelId === 'gemini-3-pro-image-preview') {
      const pricing = GEMINI_PRICING['gemini-3-pro-image-preview'];
      // Cost depends on resolution
      if (imageSize === '4K') {
        cost = pricing.perImageCost4K;
      } else {
        cost = pricing.perImageCost1K2K;
      }
      // Add input cost if we have token counts
      if (inputTokens > 0) {
        cost += (inputTokens / 1_000_000) * pricing.inputPerMillion;
      }
    }

    return { 
      inputTokens: inputTokens || 0, 
      outputTokens: outputTokens || GEMINI_PRICING[modelId as keyof typeof GEMINI_PRICING]?.imageOutputTokens || 1290,
      cost: cost || 0.039 // Default to 2.5 flash price
    };
  }

  private getAspectRatio(width: number, height: number): string {
    const ratio = width / height;

    // Match to supported aspect ratios
    if (Math.abs(ratio - 1) < 0.1) return '1:1';
    if (Math.abs(ratio - 3 / 2) < 0.1) return '3:2';
    if (Math.abs(ratio - 2 / 3) < 0.1) return '2:3';
    if (Math.abs(ratio - 4 / 3) < 0.1) return '4:3';
    if (Math.abs(ratio - 3 / 4) < 0.1) return '3:4';
    if (Math.abs(ratio - 5 / 4) < 0.1) return '5:4';
    if (Math.abs(ratio - 4 / 5) < 0.1) return '4:5';
    if (Math.abs(ratio - 16 / 9) < 0.1) return '16:9';
    if (Math.abs(ratio - 9 / 16) < 0.1) return '9:16';
    if (Math.abs(ratio - 21 / 9) < 0.1) return '21:9';

    // Default based on orientation
    if (ratio > 1) return '4:3'; // Landscape
    if (ratio < 1) return '3:4'; // Portrait
    return '1:1';
  }
}
