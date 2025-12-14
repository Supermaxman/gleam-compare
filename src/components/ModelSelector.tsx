import { Check, AlertCircle, Zap, Image as ImageIcon } from 'lucide-react';
import type { ModelConfig, GenerationMode } from '../types';
import { getAllProviderConfigs } from '../providers/registry';
import { useProviderSettings, useSelectedModels } from '../hooks/useSettings';

interface ModelSelectorProps {
  mode: GenerationMode;
}

export function ModelSelector({ mode }: ModelSelectorProps): React.ReactElement {
  const { isProviderEnabled } = useProviderSettings();
  const { selectedModels, toggleModel } = useSelectedModels();
  const providers = getAllProviderConfigs();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">
          Select Models to Compare
        </h3>
        <span className="text-sm text-slate-400">
          {selectedModels.length} selected
        </span>
      </div>

      <div className="grid gap-4">
        {providers.map(provider => {
          const enabled = isProviderEnabled(provider.id);
          const filteredModels = provider.models.filter(model => 
            mode === 'text-to-image' ? model.supportsTextToImage : model.supportsImageToImage
          );

          if (filteredModels.length === 0) return null;

          return (
            <div
              key={provider.id}
              className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden"
            >
              {/* Provider header */}
              <div className="flex items-center justify-between px-4 py-3 bg-slate-800/50 border-b border-slate-700">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      enabled
                        ? 'bg-emerald-600'
                        : 'bg-slate-600'
                    }`}
                  >
                    <Zap className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h4 className="font-medium text-white">
                      {provider.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {provider.description}
                    </p>
                  </div>
                </div>

                {!enabled && (
                  <div className="flex items-center gap-2 text-amber-400">
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-xs font-medium">API key required</span>
                  </div>
                )}
              </div>

              {/* Models grid */}
              <div className="p-4 grid gap-2 sm:grid-cols-2">
                {filteredModels.map(model => (
                  <ModelCard
                    key={model.id}
                    model={model}
                    selected={selectedModels.includes(model.id)}
                    disabled={!enabled}
                    onToggle={() => toggleModel(model.id)}
                    mode={mode}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface ModelCardProps {
  model: ModelConfig;
  selected: boolean;
  disabled: boolean;
  onToggle: () => void;
  mode: GenerationMode;
}

function ModelCard({ model, selected, disabled, onToggle, mode }: ModelCardProps): React.ReactElement {
  const supportsMode = mode === 'text-to-image' ? model.supportsTextToImage : model.supportsImageToImage;

  return (
    <button
      onClick={onToggle}
      disabled={disabled || !supportsMode}
      className={`relative flex items-start gap-3 p-3 rounded-lg border-2 text-left transition-all ${
        selected
          ? 'border-emerald-500 bg-emerald-900/20'
          : 'border-slate-700 hover:border-slate-600'
      } ${disabled || !supportsMode ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {/* Selection indicator */}
      <div
        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
          selected
            ? 'bg-emerald-600 border-emerald-600'
            : 'border-slate-600'
        }`}
      >
        {selected && <Check className="w-3 h-3 text-white" />}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-white truncate">
            {model.name}
          </span>
          {model.supportsStreaming && (
            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-emerald-900/50 text-emerald-400 rounded">
              Stream
            </span>
          )}
        </div>

        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <ImageIcon className="w-3 h-3" />
            {model.defaultSize.label}
          </span>
          <span>
            ${model.pricing.perImage.toFixed(3)}/{model.pricing.unit.split(' ')[0]}
          </span>
        </div>

        {!supportsMode && (
          <p className="mt-1 text-xs text-amber-400">
            Does not support {mode === 'text-to-image' ? 'text-to-image' : 'image-to-image'}
          </p>
        )}
      </div>
    </button>
  );
}
