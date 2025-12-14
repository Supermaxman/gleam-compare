import { useState } from 'react';
import { Loader2, AlertCircle, Download, ZoomIn, CheckCircle } from 'lucide-react';
import type { GenerationResult, StreamingProgress } from '../types';
import { getModel, getProvider } from '../providers/registry';
import { ResultModal } from './ResultModal';

export interface GenerationGridProps {
  modelIds: string[];
  progressMap: Map<string, StreamingProgress>;
  resultsMap: Map<string, GenerationResult>;
  isGenerating: boolean;
  prompt?: string;
}

export function GenerationGrid({
  modelIds,
  progressMap,
  resultsMap,
  isGenerating,
  prompt,
}: GenerationGridProps): React.ReactElement {
  const [selectedResult, setSelectedResult] = useState<GenerationResult | null>(null);

  // Always show currently selected models - cards display results if available
  const displayModelIds = modelIds;

  // Show placeholder when no models selected
  if (displayModelIds.length === 0) {
    return (
      <div 
        role="status" 
        aria-label="No models selected"
        className="flex items-center justify-center h-32 bg-slate-800/50 rounded-lg border-2 border-dashed border-slate-700"
      >
        <p className="text-slate-500 text-center text-sm">
          Select models below to compare
        </p>
      </div>
    );
  }

  // Dynamic grid: auto-fit with min 150px per card, wraps naturally
  return (
    <>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        {displayModelIds.map((modelId) => (
          <GenerationCard
            key={modelId}
            modelId={modelId}
            progress={progressMap.get(modelId)}
            result={resultsMap.get(modelId)}
            onView={(result) => setSelectedResult(result)}
          />
        ))}
      </div>

      {selectedResult && (
        <ResultModal
          result={selectedResult}
          prompt={prompt}
          onClose={() => setSelectedResult(null)}
        />
      )}
    </>
  );
}

interface GenerationCardProps {
  modelId: string;
  progress?: StreamingProgress;
  result?: GenerationResult;
  onView: (result: GenerationResult) => void;
}

function GenerationCard({ modelId, progress, result, onView }: GenerationCardProps): React.ReactElement {
  const model = getModel(modelId);
  const provider = model ? getProvider(model.providerId) : null;
  const modelName = model?.name || modelId;
  const providerName = provider?.config.name || '';

  const isGenerating = progress?.status === 'generating' || progress?.status === 'pending';
  const isComplete = result && !result.error;
  const hasError = result?.error || progress?.status === 'error';

  // Image sources: final > streaming partial
  const finalImageUrl = result?.imageBase64
    ? `data:image/png;base64,${result.imageBase64}`
    : undefined;
  const partialImageUrl = progress?.partialImageBase64
    ? `data:image/png;base64,${progress.partialImageBase64}`
    : undefined;
  const displayImage = finalImageUrl || partialImageUrl;

  return (
    <div className="group relative bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
      {/* Square image area */}
      <div className="relative aspect-square bg-slate-900">
        {hasError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mb-1" />
            <p className="text-xs text-red-400 line-clamp-2">{result?.error || progress?.message}</p>
          </div>
        ) : displayImage ? (
          <>
            <img
              src={displayImage}
              alt={modelName}
              className={`w-full h-full object-cover ${!finalImageUrl ? 'opacity-60' : ''}`}
            />
            {/* Streaming overlay */}
            {isGenerating && !finalImageUrl && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="p-2 bg-black/60 rounded-full">
                  <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
                </div>
              </div>
            )}
            {/* Hover actions for complete images */}
            {isComplete && (
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => result && onView(result)}
                  className="p-2 bg-slate-800/80 hover:bg-slate-700 rounded-lg text-white border border-slate-600"
                >
                  <ZoomIn className="w-5 h-5" />
                </button>
                <button
                  onClick={() => finalImageUrl && downloadImage(finalImageUrl, modelName)}
                  className="p-2 bg-slate-800/80 hover:bg-slate-700 rounded-lg text-white border border-slate-600"
                >
                  <Download className="w-5 h-5" />
                </button>
              </div>
            )}
          </>
        ) : isGenerating ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 rounded-full border-2 border-dashed border-slate-700" />
          </div>
        )}

        {/* Status indicator */}
        {isComplete && (
          <div className="absolute top-2 right-2">
            <CheckCircle className="w-5 h-5 text-emerald-500 drop-shadow" />
          </div>
        )}
      </div>

      {/* Model name footer */}
      <div className="px-2 py-1.5 bg-slate-800/80 border-t border-slate-700">
        <p className="text-xs font-medium text-slate-200 truncate">{modelName}</p>
        <p className="text-[10px] text-slate-500 truncate">{providerName}</p>
      </div>
    </div>
  );
}

function downloadImage(url: string, modelName: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = `${modelName.replace(/\s+/g, '-').toLowerCase()}-${Date.now()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
