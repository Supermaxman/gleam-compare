import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Image as ImageIcon, Play, Loader2, ChevronDown, ChevronUp, AlertTriangle, Ruler, Maximize } from 'lucide-react';
import type { GenerationMode, ImageSize, ModelConfig } from '../types';
import { getModelsForMode, getModel } from '../providers/registry';
import { useSelectedModels, useGlobalSettings } from '../hooks/useSettings';
import { useImageGeneration } from '../hooks/useImageGeneration';
import { GenerationGrid } from '../components/GenerationGrid';
import { CollapsibleModelSelector } from '../components/CollapsibleModelSelector';
import { ImageUpload } from '../components';

type SizeMode = 'exact' | 'aspect-ratio';

interface AspectRatio {
  label: string;
  ratio: number; // width / height
  ratioStr: string; // e.g., "16:9"
}

// Standard aspect ratios
const ASPECT_RATIOS: AspectRatio[] = [
  { label: '1:1 (Square)', ratio: 1, ratioStr: '1:1' },
  { label: '3:2 (Landscape)', ratio: 3 / 2, ratioStr: '3:2' },
  { label: '2:3 (Portrait)', ratio: 2 / 3, ratioStr: '2:3' },
  { label: '4:3 (Landscape)', ratio: 4 / 3, ratioStr: '4:3' },
  { label: '3:4 (Portrait)', ratio: 3 / 4, ratioStr: '3:4' },
  { label: '5:4 (Landscape)', ratio: 5 / 4, ratioStr: '5:4' },
  { label: '4:5 (Portrait)', ratio: 4 / 5, ratioStr: '4:5' },
  { label: '16:9 (Widescreen)', ratio: 16 / 9, ratioStr: '16:9' },
  { label: '9:16 (Vertical)', ratio: 9 / 16, ratioStr: '9:16' },
  { label: '21:9 (Ultrawide)', ratio: 21 / 9, ratioStr: '21:9' },
];

export function ComparePage(): React.ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();
  const { settings } = useGlobalSettings();
  const { selectedModels, toggleModel } = useSelectedModels();
  const { isGenerating, progress, results, generate } = useImageGeneration();

  // Initialize state from URL params or defaults
  const initialPrompt = searchParams.get('prompt') || '';
  const initialMode = (searchParams.get('mode') as GenerationMode) || 'text-to-image';

  const [mode, setMode] = useState<GenerationMode>(initialMode);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [size, setSize] = useState<ImageSize>(settings.defaultSize);
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  // Size mode: exact resolution or aspect ratio
  const [sizeMode, setSizeMode] = useState<SizeMode>('exact');
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<AspectRatio>(ASPECT_RATIOS[0]);

  // Clear URL params after reading them
  useEffect(() => {
    if (searchParams.get('prompt') || searchParams.get('mode')) {
      setSearchParams({}, { replace: true });
    }
  }, []);

  const availableModels = getModelsForMode(mode);
  const activeModels = selectedModels.filter((id) =>
    availableModels.some((m) => m.id === id)
  );

  // Get highest resolution for a model that matches the aspect ratio
  const getHighestResolutionForAspectRatio = (modelId: string, aspectRatio: AspectRatio): ImageSize | null => {
    const model = availableModels.find((m) => m.id === modelId);
    if (!model) return null;

    // Find all sizes that match the aspect ratio (within tolerance)
    const matchingSizes = model.supportedSizes.filter((s) => {
      const sizeRatio = s.width / s.height;
      return Math.abs(sizeRatio - aspectRatio.ratio) < 0.05;
    });

    if (matchingSizes.length === 0) return null;

    // Return the highest resolution
    return matchingSizes.reduce((highest, current) => {
      const highestPixels = highest.width * highest.height;
      const currentPixels = current.width * current.height;
      return currentPixels > highestPixels ? current : highest;
    });
  };

  // Check which models support the current selection
  const getModelCompatibility = (modelId: string): boolean => {
    if (sizeMode === 'exact') {
      const model = availableModels.find((m) => m.id === modelId);
      if (!model) return false;
      return model.supportedSizes.some(
        (s) => s.width === size.width && s.height === size.height
      );
    } else {
      return getHighestResolutionForAspectRatio(modelId, selectedAspectRatio) !== null;
    }
  };

  // Get compatible and incompatible models
  const compatibleModels = activeModels.filter(getModelCompatibility);
  const incompatibleModels = activeModels.filter((id) => !getModelCompatibility(id));

  // Get per-model sizes for aspect ratio mode
  const getPerModelSizes = (): Map<string, { width: number; height: number }> => {
    const sizesMap = new Map<string, { width: number; height: number }>();
    for (const modelId of compatibleModels) {
      const modelSize = getHighestResolutionForAspectRatio(modelId, selectedAspectRatio);
      if (modelSize) {
        sizesMap.set(modelId, { width: modelSize.width, height: modelSize.height });
      }
    }
    return sizesMap;
  };

  // Get info about what resolution each model will use (for display)
  const getModelResolutionInfo = (): { modelId: string; name: string; size: ImageSize }[] => {
    return compatibleModels.map((modelId) => {
      const model = getModel(modelId);
      const modelSize = getHighestResolutionForAspectRatio(modelId, selectedAspectRatio);
      return {
        modelId,
        name: model?.name || modelId,
        size: modelSize || { width: 0, height: 0, label: 'N/A' },
      };
    });
  };

  const canGenerate = prompt.trim() && compatibleModels.length > 0 && !isGenerating;

  const handleGenerate = async () => {
    if (sizeMode === 'aspect-ratio') {
      // Pass per-model sizes for aspect ratio mode
      const perModelSizes = getPerModelSizes();
      await generate(
        compatibleModels,
        {
          mode,
          prompt,
          negativePrompt: negativePrompt || undefined,
          size, // This is used as fallback/session storage
          sourceImage: sourceImage || undefined,
        },
        perModelSizes
      );
    } else {
      await generate(compatibleModels, {
        mode,
        prompt,
        negativePrompt: negativePrompt || undefined,
        size,
        sourceImage: sourceImage || undefined,
      });
    }
  };

  // Get all unique sizes across all selected models
  const getAllSupportedSizes = (): ImageSize[] => {
    const allSizes: ImageSize[] = [];
    const seen = new Set<string>();

    for (const modelId of selectedModels) {
      const model = availableModels.find((m) => m.id === modelId);
      if (model) {
        for (const s of model.supportedSizes) {
          const key = `${s.width}x${s.height}`;
          if (!seen.has(key)) {
            seen.add(key);
            allSizes.push(s);
          }
        }
      }
    }

    return allSizes.sort((a, b) => {
      const ratioA = a.width / a.height;
      const ratioB = b.width / b.height;
      if (Math.abs(ratioA - ratioB) < 0.1) {
        return b.width * b.height - a.width * a.height;
      }
      return ratioB - ratioA;
    });
  };

  // Get aspect ratios supported by at least one selected model
  const getSupportedAspectRatios = (): AspectRatio[] => {
    const supportedRatios: AspectRatio[] = [];
    
    for (const ar of ASPECT_RATIOS) {
      // Check if any selected model supports this aspect ratio
      const hasSupport = activeModels.some((modelId) => {
        return getHighestResolutionForAspectRatio(modelId, ar) !== null;
      });
      if (hasSupport) {
        supportedRatios.push(ar);
      }
    }
    
    return supportedRatios;
  };

  const supportedSizes = getAllSupportedSizes();
  const supportedAspectRatios = getSupportedAspectRatios();

  // Get the display text for current selection
  const getCurrentSizeDisplay = (): string => {
    if (sizeMode === 'exact') {
      return `${size.width}×${size.height}`;
    } else {
      return selectedAspectRatio.label;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* Results area - always visible at top */}
      <section aria-label="Generated images" className="bg-slate-900 rounded-xl border border-slate-800 p-4">
        <GenerationGrid
          modelIds={activeModels}
          progressMap={progress}
          resultsMap={results}
          isGenerating={isGenerating}
          prompt={prompt}
        />
      </section>

      {/* Prompt and Generate - compact row */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
        <div className="flex gap-3">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the image you want to generate..."
            rows={2}
            disabled={isGenerating}
            className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none text-sm"
          />
          <button
            onClick={handleGenerate}
            disabled={!canGenerate}
            className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 self-stretch"
          >
            {isGenerating ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Play className="w-5 h-5" />
            )}
            <span className="hidden sm:inline">
              {isGenerating ? 'Generating...' : 'Generate'}
            </span>
          </button>
        </div>

        {/* Incompatible models warning */}
        {incompatibleModels.length > 0 && (
          <div className="mt-2 px-3 py-2 bg-amber-900/30 border border-amber-700/50 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-400">
                <p className="font-medium mb-1">
                  {incompatibleModels.length} model{incompatibleModels.length > 1 ? 's' : ''} will be skipped ({sizeMode === 'exact' ? `${size.width}×${size.height}` : selectedAspectRatio.ratioStr} not supported):
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-amber-300/80">
                  {incompatibleModels.map((modelId) => {
                    const model = getModel(modelId);
                    return (
                      <li key={modelId}>{model?.name || modelId}</li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Aspect ratio mode - show what each model will use */}
        {sizeMode === 'aspect-ratio' && compatibleModels.length > 0 && (
          <div className="mt-2 px-3 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg">
            <p className="text-xs text-slate-400 mb-1.5">
              Each model will use its highest resolution for {selectedAspectRatio.ratioStr}:
            </p>
            <div className="flex flex-wrap gap-2">
              {getModelResolutionInfo().map(({ modelId, name, size: modelSize }) => (
                <span
                  key={modelId}
                  className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-700/50 rounded text-xs"
                >
                  <span className="text-slate-300">{name}</span>
                  <span className="text-emerald-400">{modelSize.width}×{modelSize.height}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Advanced toggle */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="mt-2 flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300"
        >
          {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {showAdvanced ? 'Hide options' : 'More options'}
        </button>

        {showAdvanced && (
          <div className="mt-3 pt-3 border-t border-slate-800 space-y-3">
            {/* Mode toggle */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-slate-500">Mode:</span>
              <div className="inline-flex p-0.5 bg-slate-800 rounded-lg">
                <button
                  onClick={() => setMode('text-to-image')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
                    mode === 'text-to-image'
                      ? 'bg-slate-700 text-emerald-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  Text to Image
                </button>
                <button
                  onClick={() => setMode('image-to-image')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
                    mode === 'image-to-image'
                      ? 'bg-slate-700 text-emerald-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-3 h-3" />
                  Image to Image
                </button>
              </div>
            </div>

            {/* Negative prompt */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Negative prompt (optional)
              </label>
              <input
                type="text"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="What to avoid in the image..."
                disabled={isGenerating}
                className="w-full px-3 py-1.5 text-sm bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>

            {/* Size mode toggle + Size selector */}
            <div className="space-y-2">
              <div className="flex items-center gap-4">
                <span className="text-xs font-medium text-slate-500">Size:</span>
                <div className="inline-flex p-0.5 bg-slate-800 rounded-lg">
                  <button
                    onClick={() => setSizeMode('exact')}
                    disabled={isGenerating}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
                      sizeMode === 'exact'
                        ? 'bg-slate-700 text-emerald-400'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Ruler className="w-3 h-3" />
                    Exact Size
                  </button>
                  <button
                    onClick={() => setSizeMode('aspect-ratio')}
                    disabled={isGenerating}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
                      sizeMode === 'aspect-ratio'
                        ? 'bg-slate-700 text-emerald-400'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Maximize className="w-3 h-3" />
                    Aspect Ratio
                  </button>
                </div>
              </div>

              {/* Dropdown based on mode */}
              {sizeMode === 'exact' ? (
                <SizeDropdown
                  sizes={supportedSizes}
                  selectedSize={size}
                  onSizeChange={setSize}
                  disabled={isGenerating}
                  selectedModels={activeModels}
                  availableModels={availableModels}
                />
              ) : (
                <AspectRatioDropdown
                  aspectRatios={supportedAspectRatios}
                  selectedAspectRatio={selectedAspectRatio}
                  onAspectRatioChange={setSelectedAspectRatio}
                  disabled={isGenerating}
                  selectedModels={activeModels}
                  availableModels={availableModels}
                  getHighestResolutionForAspectRatio={getHighestResolutionForAspectRatio}
                />
              )}
            </div>

            {/* Image upload for image-to-image */}
            {mode === 'image-to-image' && (
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Source image
                </label>
                <ImageUpload
                  image={sourceImage}
                  onImageChange={setSourceImage}
                  disabled={isGenerating}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Model selector - collapsible */}
      <CollapsibleModelSelector
        mode={mode}
        isGenerating={isGenerating}
        defaultExpanded={results.size === 0}
        selectedModels={selectedModels}
        onToggleModel={toggleModel}
      />
    </div>
  );
}

// Size dropdown with model compatibility info (for exact size mode)
interface SizeDropdownProps {
  sizes: ImageSize[];
  selectedSize: ImageSize;
  onSizeChange: (size: ImageSize) => void;
  disabled?: boolean;
  selectedModels: string[];
  availableModels: { id: string; name: string; supportedSizes: ImageSize[] }[];
}

function SizeDropdown({
  sizes,
  selectedSize,
  onSizeChange,
  disabled,
  selectedModels,
  availableModels,
}: SizeDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  const getModelCount = (size: ImageSize): number => {
    return selectedModels.filter((modelId) => {
      const model = availableModels.find((m) => m.id === modelId);
      return model?.supportedSizes.some(
        (s) => s.width === size.width && s.height === size.height
      );
    }).length;
  };

  const currentCount = getModelCount(selectedSize);

  const displaySizes = sizes.length > 0 ? sizes : [
    { width: 1024, height: 1024, label: '1024×1024 (1:1)' },
    { width: 1536, height: 1024, label: '1536×1024 (3:2)' },
    { width: 1024, height: 1536, label: '1024×1536 (2:3)' },
  ];

  return (
    <div className="relative">
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed min-w-[240px] justify-between"
      >
        <span>{selectedSize.width}×{selectedSize.height}</span>
        <span className="text-xs text-slate-500">
          {currentCount}/{selectedModels.length} models
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-1 z-20 bg-slate-800 border border-slate-700 rounded-lg shadow-xl max-h-64 overflow-y-auto min-w-[300px]">
            {displaySizes.map((size) => {
              const count = getModelCount(size);
              const isSelected = selectedSize.width === size.width && selectedSize.height === size.height;
              
              return (
                <button
                  key={`${size.width}x${size.height}`}
                  onClick={() => {
                    onSizeChange(size);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-700 ${
                    isSelected ? 'bg-slate-700 text-emerald-400' : 'text-white'
                  }`}
                >
                  <span>{size.width}×{size.height}</span>
                  <span className={`text-xs ${count === 0 ? 'text-red-400' : count === selectedModels.length ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {count}/{selectedModels.length} models
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// Aspect ratio dropdown (for aspect ratio mode)
interface AspectRatioDropdownProps {
  aspectRatios: AspectRatio[];
  selectedAspectRatio: AspectRatio;
  onAspectRatioChange: (ar: AspectRatio) => void;
  disabled?: boolean;
  selectedModels: string[];
  availableModels: { id: string; name: string; supportedSizes: ImageSize[] }[];
  getHighestResolutionForAspectRatio: (modelId: string, ar: AspectRatio) => ImageSize | null;
}

function AspectRatioDropdown({
  aspectRatios,
  selectedAspectRatio,
  onAspectRatioChange,
  disabled,
  selectedModels,
  availableModels,
  getHighestResolutionForAspectRatio,
}: AspectRatioDropdownProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  const getModelCount = (ar: AspectRatio): number => {
    return selectedModels.filter((modelId) => {
      return getHighestResolutionForAspectRatio(modelId, ar) !== null;
    }).length;
  };

  const currentCount = getModelCount(selectedAspectRatio);

  // Use provided aspect ratios or fallback to defaults
  const displayRatios = aspectRatios.length > 0 ? aspectRatios : ASPECT_RATIOS.slice(0, 3);

  return (
    <div className="relative">
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed min-w-[240px] justify-between"
      >
        <span>{selectedAspectRatio.label}</span>
        <span className="text-xs text-slate-500">
          {currentCount}/{selectedModels.length} models
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-1 z-20 bg-slate-800 border border-slate-700 rounded-lg shadow-xl max-h-64 overflow-y-auto min-w-[300px]">
            {displayRatios.map((ar) => {
              const count = getModelCount(ar);
              const isSelected = selectedAspectRatio.ratioStr === ar.ratioStr;
              
              return (
                <button
                  key={ar.ratioStr}
                  onClick={() => {
                    onAspectRatioChange(ar);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-700 ${
                    isSelected ? 'bg-slate-700 text-emerald-400' : 'text-white'
                  }`}
                >
                  <span>{ar.label}</span>
                  <span className={`text-xs ${count === 0 ? 'text-red-400' : count === selectedModels.length ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {count}/{selectedModels.length} models
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
