# Gleam Compare

A beautiful, user-friendly UI for comparing AI image generation models side by side. Generate images with multiple AI models simultaneously and compare the results.

![Gleam Compare](https://img.shields.io/badge/React-19-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-4.1-blue)

## Features

### ✨ Multi-Model Comparison
- Generate images with multiple AI models in parallel
- Compare results side by side with a dynamic, responsive grid
- View detailed information including generation time and estimated cost

### 🎨 Supported Providers

| Provider | Models | Text-to-Image | Image-to-Image |
|----------|--------|---------------|----------------|
| **OpenAI** | DALL-E 3, DALL-E 2 | ✅ | ✅ (DALL-E 2 only) |
| **Stability AI** | SD3 Large, SD3 Medium, SD3 Turbo | ✅ | ✅ |
| **Google Gemini** | Imagen 3 Pro, Imagen 3 Fast, Imagen 4 | ✅ | ❌ |

### 🎛️ Model-Specific Options
- **DALL-E 3**: Quality (Standard/HD), Style (Vivid/Natural)
- **Stable Diffusion**: CFG Scale, Seed
- **Imagen**: Number of Images

### 📊 Features
- **Generation History**: All comparisons are saved locally with IndexedDB
- **Cost Tracking**: See estimated costs per generation
- **Custom Pricing**: Override default pricing for accurate estimates
- **Theme Support**: Light, Dark, and System themes
- **Settings Persistence**: All preferences saved to localStorage
- **Export/Import**: Backup and restore your settings

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- API keys for the providers you want to use

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd gleam-compare

# Install dependencies
npm install

# Create .env file with your API keys
cp .env.example .env
```

### Environment Variables

Create a `.env` file in the project root:

```env
VITE_OPENAI_API_KEY=your-openai-api-key
VITE_STABILITY_API_KEY=your-stability-api-key
VITE_GEMINI_API_KEY=your-gemini-api-key
```

### Development

```bash
# Start development server
npm run dev

# Run tests
npm test

# Build for production
npm run build

# Preview production build
npm run preview
```

## Architecture

### Project Structure

```
src/
├── components/        # React UI components
│   ├── Layout.tsx     # Main layout with navigation
│   ├── ModelSelector.tsx
│   ├── PromptInput.tsx
│   ├── ImageUpload.tsx
│   ├── SizeSelector.tsx
│   ├── ModelOptions.tsx
│   ├── GenerationProgress.tsx
│   └── ResultsGrid.tsx
├── pages/             # Route pages
│   ├── ComparePage.tsx
│   ├── HistoryPage.tsx
│   └── SettingsPage.tsx
├── providers/         # AI provider implementations
│   ├── openai.ts
│   ├── stability.ts
│   ├── gemini.ts
│   └── registry.ts
├── hooks/             # Custom React hooks
│   ├── useSettings.ts
│   ├── useHistory.ts
│   └── useImageGeneration.ts
├── stores/            # State management
│   ├── settings.ts    # localStorage
│   └── history.ts     # IndexedDB via Dexie
├── types/             # TypeScript type definitions
└── test/              # Unit tests
```

### Adding a New Provider

1. Create a new provider file in `src/providers/`:

```typescript
import type { ImageProvider, ProviderConfig } from '../types';

export class NewProvider implements ImageProvider {
  config: ProviderConfig = {
    id: 'new-provider',
    name: 'New Provider',
    description: 'Description',
    website: 'https://example.com',
    apiKeyEnvVar: 'VITE_NEW_PROVIDER_API_KEY',
    models: [/* ... */],
  };

  async generateImage(model, request, apiKey, onProgress) {
    // Implementation
  }

  async validateApiKey(apiKey) {
    // Implementation
  }
}
```

2. Register in `src/providers/registry.ts`:

```typescript
import { NewProvider } from './new-provider';

export function initializeProviders(): void {
  // ... existing providers
  providers.set('new-provider', new NewProvider());
}
```

3. Add type to `src/types/index.ts`:

```typescript
export type ProviderId = 'openai' | 'stability' | 'gemini' | 'new-provider';
```

4. Update settings in `src/stores/settings.ts` with default provider settings.

## Technologies

- **React 19** with React Compiler
- **TypeScript 5.9**
- **Vite 7** for bundling
- **Tailwind CSS 4** for styling
- **TanStack Query** for API state management
- **Dexie** for IndexedDB storage
- **React Router** for navigation
- **Lucide React** for icons
- **Vitest** for testing

## API Notes

### OpenAI (DALL-E)
- DALL-E 3 supports text-to-image only
- DALL-E 2 supports text-to-image and image editing
- Returns revised prompts for DALL-E 3

### Stability AI (Stable Diffusion)
- SD3 models use the v2beta API
- Supports aspect ratio-based sizing
- Image-to-image uses strength parameter

### Google Gemini (Imagen)
- Uses the Generative Language API
- Imagen 4 is the latest available model
- Some older model names may be deprecated

## License

MIT
