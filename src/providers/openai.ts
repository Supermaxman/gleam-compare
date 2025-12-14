import type {
  ImageProvider,
  ProviderConfig,
  ModelConfig,
  GenerationRequest,
  GenerationResult,
  StreamingProgress,
  ErrorDetails,
} from '../types';
import OpenAI from 'openai';
import { v4 as uuidv4 } from 'uuid';

export class OpenAIProvider implements ImageProvider {
  config: ProviderConfig = {
    id: 'openai',
    name: 'OpenAI',
    description: 'DALL-E and GPT image generation models by OpenAI',
    website: 'https://platform.openai.com',
    apiKeyEnvVar: 'VITE_OPENAI_API_KEY',
    models: [
      {
        id: 'gpt-image-1',
        name: 'GPT Image 1',
        providerId: 'openai',
        supportsTextToImage: true,
        supportsImageToImage: true,
        supportsStreaming: true,
        supportedSizes: [
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1536, height: 1024, label: '1536×1024 (3:2 landscape)' },
          { width: 1024, height: 1536, label: '1024×1536 (2:3 portrait)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [
          {
            id: 'quality',
            name: 'Quality',
            type: 'select',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: 'low', label: 'Low (~$0.011-0.016)' },
              { value: 'medium', label: 'Medium (~$0.02-0.03)' },
              { value: 'high', label: 'High (~$0.04-0.08)' },
            ],
            default: 'auto',
            description: 'Image quality level. Higher quality takes longer and costs more.',
          },
          {
            id: 'background',
            name: 'Background',
            type: 'select',
            options: [
              { value: 'auto', label: 'Auto' },
              { value: 'transparent', label: 'Transparent' },
              { value: 'opaque', label: 'Opaque' },
            ],
            default: 'auto',
            description: 'Set transparency for the background. Transparent requires PNG or WebP output.',
          },
          {
            id: 'output_format',
            name: 'Output Format',
            type: 'select',
            options: [
              { value: 'png', label: 'PNG' },
              { value: 'jpeg', label: 'JPEG' },
              { value: 'webp', label: 'WebP' },
            ],
            default: 'png',
            description: 'Output image format. PNG/WebP support transparency.',
          },
          {
            id: 'moderation',
            name: 'Moderation',
            type: 'select',
            options: [
              { value: 'auto', label: 'Auto (standard)' },
              { value: 'low', label: 'Low (less restrictive)' },
            ],
            default: 'auto',
            description: 'Content moderation level.',
          },
        ],
        pricing: {
          perImage: 0.03,
          currency: 'USD',
          unit: 'per image (medium quality)',
          note: 'Low: $0.011-0.016, Medium: $0.02-0.03, High: $0.04-0.08',
        },
      },
      {
        id: 'dall-e-3',
        name: 'DALL-E 3',
        providerId: 'openai',
        supportsTextToImage: true,
        supportsImageToImage: false,
        supportsStreaming: false,
        supportedSizes: [
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
          { width: 1024, height: 1792, label: '1024×1792 (9:16)' },
          { width: 1792, height: 1024, label: '1792×1024 (16:9)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [
          {
            id: 'quality',
            name: 'Quality',
            type: 'select',
            options: [
              { value: 'standard', label: 'Standard ($0.04)' },
              { value: 'hd', label: 'HD ($0.08)' },
            ],
            default: 'standard',
            description: 'HD produces higher quality with more detail.',
          },
          {
            id: 'style',
            name: 'Style',
            type: 'select',
            options: [
              { value: 'vivid', label: 'Vivid' },
              { value: 'natural', label: 'Natural' },
            ],
            default: 'vivid',
            description: 'Vivid = hyper-real and dramatic. Natural = more realistic.',
          },
        ],
        pricing: {
          perImage: 0.04,
          currency: 'USD',
          unit: 'per image (standard)',
          note: 'HD quality: $0.08 per image',
        },
      },
      {
        id: 'dall-e-2',
        name: 'DALL-E 2',
        providerId: 'openai',
        supportsTextToImage: true,
        supportsImageToImage: true,
        supportsStreaming: false,
        supportedSizes: [
          { width: 256, height: 256, label: '256×256 (1:1)' },
          { width: 512, height: 512, label: '512×512 (1:1)' },
          { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        ],
        defaultSize: { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
        customOptions: [],
        pricing: {
          perImage: 0.02,
          currency: 'USD',
          unit: 'per image (1024×1024)',
          note: '256×256: $0.016, 512×512: $0.018, 1024×1024: $0.02',
        },
      },
    ],
  };

  private createClient(apiKey: string): OpenAI {
    return new OpenAI({
      apiKey,
      dangerouslyAllowBrowser: true,
    });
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

      // Handle gpt-image-1
      if (model.id === 'gpt-image-1') {
        if (request.mode === 'image-to-image' && request.sourceImage) {
          return await this.generateGptImage1Edit(client, model, request, resultId, startTime, onProgress);
        }
        return await this.generateWithGptImage1(client, model, request, resultId, startTime, onProgress);
      }

      // Handle DALL-E 2 image-to-image
      if (request.mode === 'image-to-image' && model.id === 'dall-e-2' && request.sourceImage) {
        return await this.generateDalle2Edit(client, model, request, resultId, startTime, onProgress);
      }

      // Standard DALL-E generation
      return await this.generateDalle(client, model, request, resultId, startTime, onProgress);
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
        providerId: 'openai',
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
      
      // OpenAI SDK error format
      if ('status' in errObj && 'message' in errObj) {
        return {
          code: errObj.status as number,
          status: errObj.code as string,
          message: errObj.message as string,
          rawResponse: error,
        };
      }
      
      // Standard error with message
      if ('message' in errObj) {
        return {
          code: errObj.code as number | string,
          status: errObj.status as string,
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

  private async generateWithGptImage1(
    client: OpenAI,
    model: ModelConfig,
    request: GenerationRequest,
    resultId: string,
    startTime: number,
    onProgress?: (progress: StreamingProgress) => void
  ): Promise<GenerationResult> {
    const quality = (request.modelOptions.quality as 'low' | 'medium' | 'high' | 'auto') || 'auto';
    const background = (request.modelOptions.background as 'transparent' | 'opaque' | 'auto') || 'auto';
    const outputFormat = (request.modelOptions.output_format as 'png' | 'jpeg' | 'webp') || 'png';
    const moderation = (request.modelOptions.moderation as 'low' | 'auto') || 'auto';
    const size = `${request.size.width}x${request.size.height}` as
      | '1024x1024'
      | '1024x1536'
      | '1536x1024'
      | 'auto';

    onProgress?.({
      modelId: model.id,
      progress: 20,
      status: 'generating',
      message: 'Streaming generation...',
    });

    // Build params with all options
    const params: Record<string, unknown> = {
      model: 'gpt-image-1',
      prompt: request.prompt,
      size,
      stream: true,
      partial_images: 2,
    };

    // Only add non-auto options
    if (quality !== 'auto') params.quality = quality;
    if (background !== 'auto') params.background = background;
    if (outputFormat !== 'png') params.output_format = outputFormat;
    if (moderation !== 'auto') params.moderation = moderation;

    // Use streaming for gpt-image-1 with prompt parameter
    const stream = await client.images.generate(params as OpenAI.Images.ImageGenerateParams);

    let finalImageBase64: string | undefined;
    let progressCount = 0;

    for await (const event of stream) {
      if (event.type === 'image_generation.partial_image') {
        progressCount++;
        const progress = Math.min(20 + progressCount * 30, 90);
        onProgress?.({
          modelId: model.id,
          progress,
          status: 'generating',
          message: `Receiving partial image ${event.partial_image_index + 1}...`,
          partialImageBase64: event.b64_json,
        });
        // Don't store partial images as the final result
      } else if (event.type === 'image_generation.completed') {
        // This is the final complete image
        finalImageBase64 = event.b64_json;
      }
    }

    if (!finalImageBase64) {
      throw new Error('No image received from stream');
    }

    onProgress?.({
      modelId: model.id,
      progress: 100,
      status: 'complete',
      message: 'Complete!',
    });

    return {
      id: resultId,
      modelId: model.id,
      providerId: 'openai',
      imageBase64: finalImageBase64,
      generationTimeMs: Date.now() - startTime,
      estimatedCost: this.calculateGptImage1Cost(quality === 'auto' ? 'medium' : quality, request.size.width, request.size.height),
      timestamp: Date.now(),
      imageWidth: request.size.width,
      imageHeight: request.size.height,
      modelOptions: {
        quality,
        background,
        output_format: outputFormat,
        moderation,
      },
    };
  }

  private async generateGptImage1Edit(
    client: OpenAI,
    model: ModelConfig,
    request: GenerationRequest,
    resultId: string,
    startTime: number,
    onProgress?: (progress: StreamingProgress) => void
  ): Promise<GenerationResult> {
    const quality = (request.modelOptions.quality as 'low' | 'medium' | 'high') || 'medium';
    const size = `${request.size.width}x${request.size.height}` as
      | '1024x1024'
      | '1024x1536'
      | '1536x1024';

    // Convert base64 to File for the SDK
    const imageFile = await this.base64ToFile(request.sourceImage!, 'image.png');

    onProgress?.({
      modelId: model.id,
      progress: 20,
      status: 'generating',
      message: 'Streaming edit...',
    });

    // Use streaming for gpt-image-1 edit
    const stream = await client.images.edit({
      model: 'gpt-image-1',
      image: imageFile,
      prompt: request.prompt,
      quality,
      size,
      stream: true,
      partial_images: 2,
    });

    let finalImageBase64: string | undefined;
    let progressCount = 0;

    for await (const event of stream) {
      if (event.type === 'image_edit.partial_image') {
        progressCount++;
        const progress = Math.min(20 + progressCount * 30, 90);
        onProgress?.({
          modelId: model.id,
          progress,
          status: 'generating',
          message: `Receiving partial image ${event.partial_image_index + 1}...`,
          partialImageBase64: event.b64_json,
        });
        // Don't store partial images as the final result
      } else if (event.type === 'image_edit.completed') {
        // This is the final complete image
        finalImageBase64 = event.b64_json;
      }
    }

    if (!finalImageBase64) {
      throw new Error('No image received from stream');
    }

    onProgress?.({
      modelId: model.id,
      progress: 100,
      status: 'complete',
      message: 'Complete!',
    });

    return {
      id: resultId,
      modelId: model.id,
      providerId: 'openai',
      imageBase64: finalImageBase64,
      generationTimeMs: Date.now() - startTime,
      estimatedCost: this.calculateGptImage1Cost(quality, request.size.width, request.size.height),
      timestamp: Date.now(),
      imageWidth: request.size.width,
      imageHeight: request.size.height,
    };
  }

  private async generateDalle(
    client: OpenAI,
    model: ModelConfig,
    request: GenerationRequest,
    resultId: string,
    startTime: number,
    onProgress?: (progress: StreamingProgress) => void
  ): Promise<GenerationResult> {
    const size = `${request.size.width}x${request.size.height}` as
      | '256x256'
      | '512x512'
      | '1024x1024'
      | '1024x1792'
      | '1792x1024';

    const params: OpenAI.Images.ImageGenerateParams = {
      model: model.id,
      prompt: request.prompt,
      n: 1,
      size,
      response_format: 'b64_json',
    };

    // Add DALL-E 3 specific options
    if (model.id === 'dall-e-3') {
      if (request.modelOptions.quality) {
        params.quality = request.modelOptions.quality as 'standard' | 'hd';
      }
      if (request.modelOptions.style) {
        params.style = request.modelOptions.style as 'vivid' | 'natural';
      }
    }

    onProgress?.({
      modelId: model.id,
      progress: 50,
      status: 'generating',
      message: 'Processing...',
    });

    const response = await client.images.generate(params);

    onProgress?.({
      modelId: model.id,
      progress: 100,
      status: 'complete',
      message: 'Complete!',
    });

    const imageData = response.data[0];
    let estimatedCost = model.pricing.perImage;
    if (model.id === 'dall-e-3' && request.modelOptions.quality === 'hd') {
      estimatedCost = 0.08;
    }

    // Collect used options
    const usedOptions: Record<string, string | number | boolean> = {};
    if (model.id === 'dall-e-3') {
      if (request.modelOptions.quality) usedOptions.quality = request.modelOptions.quality as string;
      if (request.modelOptions.style) usedOptions.style = request.modelOptions.style as string;
    }

    return {
      id: resultId,
      modelId: model.id,
      providerId: 'openai',
      imageBase64: imageData.b64_json,
      revisedPrompt: imageData.revised_prompt,
      generationTimeMs: Date.now() - startTime,
      estimatedCost,
      timestamp: Date.now(),
      imageWidth: request.size.width,
      imageHeight: request.size.height,
      modelOptions: Object.keys(usedOptions).length > 0 ? usedOptions : undefined,
    };
  }

  private async generateDalle2Edit(
    client: OpenAI,
    model: ModelConfig,
    request: GenerationRequest,
    resultId: string,
    startTime: number,
    onProgress?: (progress: StreamingProgress) => void
  ): Promise<GenerationResult> {
    // Convert base64 to File for the SDK
    const imageFile = await this.base64ToFile(request.sourceImage!, 'image.png');
    
    const params: OpenAI.Images.ImageEditParams = {
      image: imageFile,
      prompt: request.prompt,
      model: 'dall-e-2',
      n: 1,
      size: `${request.size.width}x${request.size.height}` as '256x256' | '512x512' | '1024x1024',
      response_format: 'b64_json',
    };

    if (request.mask) {
      params.mask = await this.base64ToFile(request.mask, 'mask.png');
    }

    onProgress?.({
      modelId: model.id,
      progress: 50,
      status: 'generating',
      message: 'Processing edit...',
    });

    const response = await client.images.edit(params);

    onProgress?.({
      modelId: model.id,
      progress: 100,
      status: 'complete',
      message: 'Complete!',
    });

    return {
      id: resultId,
      modelId: model.id,
      providerId: 'openai',
      imageBase64: response.data[0].b64_json,
      generationTimeMs: Date.now() - startTime,
      estimatedCost: model.pricing.perImage,
      timestamp: Date.now(),
      imageWidth: request.size.width,
      imageHeight: request.size.height,
    };
  }

  private calculateGptImage1Cost(
    quality: 'low' | 'medium' | 'high',
    width: number,
    height: number
  ): number {
    // Pricing based on quality and size
    const pixels = width * height;
    const isLarge = pixels > 1024 * 1024;

    const pricing: Record<string, number> = {
      'low-small': 0.011,
      'low-large': 0.016,
      'medium-small': 0.02,
      'medium-large': 0.03,
      'high-small': 0.04,
      'high-large': 0.08,
    };

    const key = `${quality}-${isLarge ? 'large' : 'small'}`;
    return pricing[key] || 0.03;
  }

  async validateApiKey(apiKey: string): Promise<boolean> {
    try {
      const client = this.createClient(apiKey);
      await client.models.list();
      return true;
    } catch {
      return false;
    }
  }

  private async base64ToFile(base64: string, filename: string): Promise<File> {
    const base64Data = base64.replace(/^data:image\/\w+;base64,/, '');
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'image/png' });
    return new File([blob], filename, { type: 'image/png' });
  }
}
