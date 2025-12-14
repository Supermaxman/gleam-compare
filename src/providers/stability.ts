import type {
  ImageProvider,
  ProviderConfig,
  ModelConfig,
  GenerationRequest,
  GenerationResult,
  StreamingProgress,
  ErrorDetails,
} from '../types';
import { v4 as uuidv4 } from 'uuid';

const STABILITY_API_URL = 'https://api.stability.ai';

export class StabilityProvider implements ImageProvider {
  config: ProviderConfig = {
    id: 'stability',
    name: 'Stability AI',
    description: 'Stable Diffusion 3 models by Stability AI',
    website: 'https://stability.ai',
    apiKeyEnvVar: 'VITE_STABILITY_API_KEY',
    models: [
      {
        id: 'sd3-large',
        name: 'Stable Diffusion 3.5 Large',
        providerId: 'stability',
        supportsTextToImage: true,
        supportsImageToImage: true,
        supportsStreaming: false,
        supportedSizes: [
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1344, height: 768, label: '1344×768 (16:9)' },
          { width: 768, height: 1344, label: '768×1344 (9:16)' },
          { width: 1216, height: 832, label: '1216×832 (3:2)' },
          { width: 832, height: 1216, label: '832×1216 (2:3)' },
          { width: 1536, height: 640, label: '1536×640 (21:9)' },
          { width: 640, height: 1536, label: '640×1536 (9:21)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [
          {
            id: 'cfg_scale',
            name: 'CFG Scale',
            type: 'number',
            min: 1,
            max: 10,
            step: 0.5,
            default: 7,
            description: 'How strictly the model follows the prompt. Higher = more literal.',
          },
          {
            id: 'seed',
            name: 'Seed',
            type: 'number',
            min: 0,
            max: 4294967295,
            step: 1,
            default: 0,
            description: 'Random seed for reproducibility. 0 = random.',
          },
        ],
        pricing: {
          perImage: 0.065,
          currency: 'USD',
          unit: 'per image',
          note: 'SD3.5 Large: 6.5 credits = $0.065',
        },
      },
      {
        id: 'sd3-medium',
        name: 'Stable Diffusion 3 Medium',
        providerId: 'stability',
        supportsTextToImage: true,
        supportsImageToImage: true,
        supportsStreaming: false,
        supportedSizes: [
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1344, height: 768, label: '1344×768 (16:9)' },
          { width: 768, height: 1344, label: '768×1344 (9:16)' },
          { width: 1216, height: 832, label: '1216×832 (3:2)' },
          { width: 832, height: 1216, label: '832×1216 (2:3)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [
          {
            id: 'cfg_scale',
            name: 'CFG Scale',
            type: 'number',
            min: 1,
            max: 10,
            step: 0.5,
            default: 7,
            description: 'How strictly the model follows the prompt. Higher = more literal.',
          },
          {
            id: 'seed',
            name: 'Seed',
            type: 'number',
            min: 0,
            max: 4294967295,
            step: 1,
            default: 0,
            description: 'Random seed for reproducibility. 0 = random.',
          },
        ],
        pricing: {
          perImage: 0.035,
          currency: 'USD',
          unit: 'per image',
          note: 'SD3 Medium: 3.5 credits = $0.035',
        },
      },
      {
        id: 'sd3-turbo',
        name: 'Stable Diffusion 3.5 Large Turbo',
        providerId: 'stability',
        supportsTextToImage: true,
        supportsImageToImage: false,
        supportsStreaming: false,
        supportedSizes: [
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1344, height: 768, label: '1344×768 (16:9)' },
          { width: 768, height: 1344, label: '768×1344 (9:16)' },
          { width: 1216, height: 832, label: '1216×832 (3:2)' },
          { width: 832, height: 1216, label: '832×1216 (2:3)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [
          {
            id: 'seed',
            name: 'Seed',
            type: 'number',
            min: 0,
            max: 4294967295,
            step: 1,
            default: 0,
            description: 'Random seed for reproducibility. 0 = random.',
          },
        ],
        pricing: {
          perImage: 0.04,
          currency: 'USD',
          unit: 'per image',
          note: 'SD3.5 Large Turbo: 4 credits = $0.04. Faster generation.',
        },
      },
    ],
  };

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

      const formData = new FormData();
      formData.append('prompt', request.prompt);
      
      if (request.negativePrompt) {
        formData.append('negative_prompt', request.negativePrompt);
      }

      // Map model ID to API model name
      const modelName = this.getApiModelName(model.id);
      formData.append('model', modelName);
      
      // Handle aspect ratio instead of explicit dimensions for SD3
      const aspectRatio = this.getAspectRatio(request.size.width, request.size.height);
      formData.append('aspect_ratio', aspectRatio);
      formData.append('output_format', 'png');
      formData.append('mode', 'text-to-image'); // Default to text-to-image

      // Add custom options
      if (request.modelOptions.cfg_scale && model.id !== 'sd3-turbo') {
        formData.append('cfg_scale', String(request.modelOptions.cfg_scale));
      }
      
      if (request.modelOptions.seed && Number(request.modelOptions.seed) > 0) {
        formData.append('seed', String(request.modelOptions.seed));
      }

      // Image-to-image
      if (request.mode === 'image-to-image' && request.sourceImage) {
        const imageBlob = await this.base64ToBlob(request.sourceImage);
        formData.append('image', imageBlob, 'image.png');
        formData.append('strength', '0.7'); // How much to transform the image
        // Override mode for image-to-image
        formData.delete('mode');
        formData.append('mode', 'image-to-image');
      }

      onProgress?.({
        modelId: model.id,
        progress: 30,
        status: 'generating',
        message: 'Sending request...',
      });

      const response = await fetch(`${STABILITY_API_URL}/v2beta/stable-image/generate/sd3`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'image/*',
        },
        body: formData,
      });

      onProgress?.({
        modelId: model.id,
        progress: 70,
        status: 'generating',
        message: 'Processing response...',
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData = JSON.parse(errorText) as { message?: string; errors?: string[] };
          errorMessage = errorData.message || errorData.errors?.join(', ') || errorMessage;
        } catch {
          // Use default error message
        }
        throw new Error(errorMessage);
      }

      // Get the image as a blob and convert to base64
      const imageBlob = await response.blob();
      const imageBase64 = await this.blobToBase64(imageBlob);

      onProgress?.({
        modelId: model.id,
        progress: 100,
        status: 'complete',
        message: 'Complete!',
      });

      const generationTimeMs = Date.now() - startTime;

      // Collect used options
      const usedOptions: Record<string, string | number | boolean> = {};
      if (request.modelOptions.cfg_scale) usedOptions.cfg_scale = request.modelOptions.cfg_scale as number;
      if (request.modelOptions.seed && request.modelOptions.seed !== 0) usedOptions.seed = request.modelOptions.seed as number;

      return {
        id: resultId,
        modelId: model.id,
        providerId: 'stability',
        imageBase64,
        generationTimeMs,
        estimatedCost: model.pricing.perImage,
        timestamp: Date.now(),
        imageWidth: request.size.width,
        imageHeight: request.size.height,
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
        providerId: 'stability',
        error: errorDetails.message,
        errorDetails,
        generationTimeMs: Date.now() - startTime,
        estimatedCost: 0,
        timestamp: Date.now(),
      };
    }
  }

  private parseError(error: unknown): ErrorDetails {
    if (error && typeof error === 'object') {
      const errObj = error as Record<string, unknown>;
      
      // Stability API error format
      if ('message' in errObj) {
        return {
          code: errObj.id as string || errObj.code as number | string,
          status: errObj.name as string,
          message: errObj.message as string,
          rawResponse: error,
        };
      }
    }
    
    if (error instanceof Error) {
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
      const response = await fetch(`${STABILITY_API_URL}/v1/user/account`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
        },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  private getApiModelName(modelId: string): string {
    switch (modelId) {
      case 'sd3-large':
        return 'sd3.5-large';
      case 'sd3-medium':
        return 'sd3-medium';
      case 'sd3-turbo':
        return 'sd3.5-large-turbo';
      default:
        return 'sd3-medium';
    }
  }

  private getAspectRatio(width: number, height: number): string {
    const ratio = width / height;
    if (Math.abs(ratio - 1) < 0.1) return '1:1';
    if (Math.abs(ratio - 16/9) < 0.1) return '16:9';
    if (Math.abs(ratio - 9/16) < 0.1) return '9:16';
    if (Math.abs(ratio - 3/2) < 0.1) return '3:2';
    if (Math.abs(ratio - 2/3) < 0.1) return '2:3';
    if (Math.abs(ratio - 4/3) < 0.1) return '4:3';
    if (Math.abs(ratio - 3/4) < 0.1) return '3:4';
    if (Math.abs(ratio - 21/9) < 0.1) return '21:9';
    if (Math.abs(ratio - 9/21) < 0.1) return '9:21';
    if (ratio > 1) return '16:9';
    return '9:16';
  }

  private async base64ToBlob(base64: string): Promise<Blob> {
    const base64Data = base64.replace(/^data:image\/\w+;base64,/, '');
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: 'image/png' });
  }

  private async blobToBase64(blob: Blob): Promise<string> {
    // Use arrayBuffer which works in both browser and Node.js
    const arrayBuffer = await blob.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    
    // Convert to base64
    let binary = '';
    for (let i = 0; i < uint8Array.length; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    return btoa(binary);
  }
}
