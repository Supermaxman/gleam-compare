import { useState } from 'react';
import { ChevronDown, ChevronUp, Check, Settings2 } from 'lucide-react';
import type { GenerationMode, ModelConfig, ProviderId } from '../types';
import { getAllProviderConfigs, getModelsForMode } from '../providers/registry';
import { getProviderSettings } from '../stores/settings';
import { ModelOptionEditor } from './ModelOptionEditor';

export interface CollapsibleModelSelectorProps {
  mode: GenerationMode;
  isGenerating: boolean;
  defaultExpanded?: boolean;
  selectedModels: string[];
  onToggleModel: (modelId: string) => void;
}

export function CollapsibleModelSelector({
  mode,
  isGenerating,
  defaultExpanded = true,
  selectedModels,
  onToggleModel,
}: CollapsibleModelSelectorProps): React.ReactElement {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const providers = getAllProviderConfigs();
  const availableModels = getModelsForMode(mode);

  // Auto-collapse when generating starts
  const expanded = isGenerating ? false : isExpanded;

  const activeCount = selectedModels.filter((id) =>
    availableModels.some((m) => m.id === id)
  ).length;

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
      {/* Header - always visible */}
      <button
        onClick={() => !isGenerating && setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 hover:bg-slate-800/50 transition-colors"
        disabled={isGenerating}
      >
        <div className="flex items-center gap-2">
          <Settings2 className="w-4 h-4 text-slate-500" />
          <span className="font-medium text-white text-sm">
            Models
          </span>
          <span className="px-2 py-0.5 text-xs font-medium bg-emerald-900/50 text-emerald-400 rounded-full">
            {activeCount} selected
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500" />
        )}
      </button>

      {/* Expandable content */}
      {expanded && (
        <div className="border-t border-slate-800 p-3 space-y-3">
          {providers.map((provider) => {
            const providerModels = availableModels.filter(
              (m) => m.providerId === provider.id
            );
            if (providerModels.length === 0) return null;

            const providerSettings = getProviderSettings(provider.id);
            const hasApiKey = !!providerSettings.apiKey;

            return (
              <ProviderSection
                key={provider.id}
                providerName={provider.name}
                providerId={provider.id}
                models={providerModels}
                selectedModels={selectedModels}
                onToggleModel={onToggleModel}
                hasApiKey={hasApiKey}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ProviderSectionProps {
  providerName: string;
  providerId: ProviderId;
  models: ModelConfig[];
  selectedModels: string[];
  onToggleModel: (modelId: string) => void;
  hasApiKey: boolean;
}

function ProviderSection({
  providerName,
  models,
  selectedModels,
  onToggleModel,
  hasApiKey,
}: ProviderSectionProps): React.ReactElement {
  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          {providerName}
        </span>
        {!hasApiKey && (
          <span className="text-[10px] px-1.5 py-0.5 bg-amber-900/50 text-amber-400 rounded">
            No API key
          </span>
        )}
      </div>

      {models.map((model) => {
        const isSelected = selectedModels.includes(model.id);
        const isModelExpanded = expandedModel === model.id;
        const hasOptions = model.customOptions.length > 0;

        return (
          <div key={model.id} className="space-y-1">
            <div className="flex items-center gap-2">
              {/* Model checkbox */}
              <button
                onClick={() => onToggleModel(model.id)}
                disabled={!hasApiKey}
                className={`flex-1 flex items-center gap-2 p-2 rounded-lg text-left transition-colors ${
                  isSelected
                    ? 'bg-emerald-900/30 border border-emerald-700/50'
                    : 'bg-slate-800/50 border border-transparent hover:border-slate-700'
                } ${!hasApiKey ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                    isSelected
                      ? 'bg-emerald-600 border-emerald-600'
                      : 'border-slate-600'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-white" />}
                </div>
                <span
                  className={`text-sm ${
                    isSelected
                      ? 'text-emerald-400 font-medium'
                      : 'text-slate-300'
                  }`}
                >
                  {model.name}
                </span>
              </button>

              {/* Options toggle */}
              {hasOptions && isSelected && (
                <button
                  onClick={() => setExpandedModel(isModelExpanded ? null : model.id)}
                  className="p-2 text-slate-500 hover:text-slate-300"
                  title="Model options"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${isModelExpanded ? 'rotate-180' : ''}`}
                  />
                </button>
              )}
            </div>

            {/* Model options dropdown */}
            {hasOptions && isSelected && isModelExpanded && (
              <div className="ml-6 p-2 bg-slate-800/50 rounded-lg">
                <ModelOptionEditor modelId={model.id} options={model.customOptions} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
