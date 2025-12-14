import { useState } from 'react';
import { 
  Key, 
  Check, 
  ExternalLink, 
  Eye, 
  EyeOff,
  Loader2,
  DollarSign,
  Save,
  AlertCircle
} from 'lucide-react';
import type { ProviderId } from '../types';
import { getAllProviderConfigs, getProvider } from '../providers/registry';
import { useProviderSettings } from '../hooks/useSettings';

export function SettingsPage(): React.ReactElement {
  const { settings: providerSettings, setApiKey, toggleProvider } = useProviderSettings();
  const providers = getAllProviderConfigs();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">
          Settings
        </h1>
        <p className="mt-1 text-slate-400 text-sm">
          Configure your API keys and preferences
        </p>
      </div>

      {/* Provider settings */}
      <div className="space-y-3">
        <h2 className="text-sm font-medium text-slate-400 uppercase tracking-wide">
          API Providers
        </h2>
        
        {providers.map(provider => (
          <ProviderSettings
            key={provider.id}
            providerId={provider.id}
            name={provider.name}
            description={provider.description}
            website={provider.website}
            apiKey={providerSettings[provider.id].apiKey}
            enabled={providerSettings[provider.id].enabled}
            onApiKeyChange={(key) => setApiKey(provider.id, key)}
            onToggle={(enabled) => toggleProvider(provider.id, enabled)}
          />
        ))}
      </div>

      {/* Pricing settings */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
        <h2 className="text-sm font-medium text-white mb-3">
          Custom Pricing
        </h2>
        <p className="text-xs text-slate-400 mb-4">
          Override default pricing for more accurate cost estimates. Prices are per image in USD.
        </p>
        
        <div className="space-y-4">
          {providers.map(provider => (
            <div key={provider.id}>
              <h3 className="text-xs font-medium text-slate-500 mb-2">
                {provider.name}
              </h3>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {provider.models.map(model => (
                  <div
                    key={model.id}
                    className="flex items-center justify-between p-2 bg-slate-800/50 rounded-lg"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-300">
                        {model.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Default: ${model.pricing.perImage.toFixed(4)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3 text-slate-500" />
                      <input
                        type="number"
                        step="0.001"
                        min="0"
                        placeholder={model.pricing.perImage.toFixed(4)}
                        className="w-16 px-1.5 py-0.5 text-xs text-right bg-slate-700 border border-slate-600 rounded text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Data management */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
        <h2 className="text-sm font-medium text-white mb-3">
          Data Management
        </h2>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-white">Export Settings</p>
              <p className="text-xs text-slate-500">
                Download your settings as a JSON file
              </p>
            </div>
            <button
              onClick={() => exportSettings()}
              className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors"
            >
              Export
            </button>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-white">Import Settings</p>
              <p className="text-xs text-slate-500">
                Restore settings from a JSON file
              </p>
            </div>
            <label className="px-3 py-1.5 text-xs bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors cursor-pointer">
              Import
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) importSettings(file);
                }}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex items-center justify-between p-3 bg-red-950/30 rounded-lg border border-red-900/50">
            <div>
              <p className="text-sm font-medium text-red-400">Clear All Data</p>
              <p className="text-xs text-red-400/70">
                Delete all settings and history. This cannot be undone.
              </p>
            </div>
            <button
              onClick={() => {
                if (confirm('Are you sure? This will delete all your settings and history.')) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
              className="px-3 py-1.5 text-xs bg-red-600 text-white rounded-lg hover:bg-red-500 transition-colors"
            >
              Clear All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ProviderSettingsProps {
  providerId: ProviderId;
  name: string;
  description: string;
  website: string;
  apiKey: string;
  enabled: boolean;
  onApiKeyChange: (key: string) => void;
  onToggle: (enabled: boolean) => void;
}

function ProviderSettings({
  providerId,
  name,
  description,
  website,
  apiKey,
  enabled,
  onApiKeyChange,
  onToggle,
}: ProviderSettingsProps): React.ReactElement {
  const [showKey, setShowKey] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<boolean | null>(null);
  const [localKey, setLocalKey] = useState(apiKey);

  const validateKey = async () => {
    if (!localKey) return;
    
    setIsValidating(true);
    setValidationResult(null);
    
    try {
      const provider = getProvider(providerId);
      if (provider) {
        const isValid = await provider.validateApiKey(localKey);
        setValidationResult(isValid);
        if (isValid) {
          onApiKeyChange(localKey);
        }
      }
    } catch {
      setValidationResult(false);
    } finally {
      setIsValidating(false);
    }
  };

  const saveKey = () => {
    onApiKeyChange(localKey);
    setValidationResult(null);
  };

  const hasUnsavedChanges = localKey !== apiKey;

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            apiKey && enabled
              ? 'bg-emerald-600'
              : 'bg-slate-700'
          }`}>
            <Key className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="font-medium text-white text-sm">{name}</h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
          >
            Get API Key
            <ExternalLink className="w-3 h-3" />
          </a>
          
          <button
            onClick={() => onToggle(!enabled)}
            className={`relative w-9 h-5 rounded-full transition-colors ${
              enabled && apiKey ? 'bg-emerald-600' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                enabled && apiKey ? 'left-[18px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type={showKey ? 'text' : 'password'}
              value={localKey}
              onChange={(e) => {
                setLocalKey(e.target.value);
                setValidationResult(null);
              }}
              placeholder="Enter your API key"
              className="w-full px-3 py-2 pr-9 text-sm rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          
          {hasUnsavedChanges && (
            <button
              onClick={saveKey}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-500 transition-colors"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
          )}
          
          <button
            onClick={validateKey}
            disabled={!localKey || isValidating}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 text-slate-300 text-sm rounded-lg hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isValidating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              'Test'
            )}
          </button>
        </div>

        {validationResult !== null && (
          <div className={`flex items-center gap-1.5 text-xs ${
            validationResult ? 'text-emerald-400' : 'text-red-400'
          }`}>
            {validationResult ? (
              <>
                <Check className="w-3.5 h-3.5" />
                API key is valid
              </>
            ) : (
              <>
                <AlertCircle className="w-3.5 h-3.5" />
                API key is invalid or couldn't be verified
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function exportSettings() {
  const settings = {
    globalSettings: localStorage.getItem('gleam-compare-settings'),
    providerSettings: localStorage.getItem('gleam-compare-provider-settings'),
    selectedModels: localStorage.getItem('gleam-compare-selected-models'),
    modelOptions: localStorage.getItem('gleam-compare-model-options'),
  };
  
  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gleam-compare-settings-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function importSettings(file: File) {
  try {
    const text = await file.text();
    const settings = JSON.parse(text) as Record<string, string | null>;
    
    for (const [key, value] of Object.entries(settings)) {
      if (value) {
        localStorage.setItem(key, value);
      }
    }
    
    window.location.reload();
  } catch {
    alert('Failed to import settings. Make sure the file is valid JSON.');
  }
}
