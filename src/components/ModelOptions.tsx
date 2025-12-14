import { Settings2 } from 'lucide-react';
import type { ModelConfig, ModelOption } from '../types';
import { useModelOptions } from '../hooks/useSettings';

interface ModelOptionsProps {
  model: ModelConfig;
}

export function ModelOptions({ model }: ModelOptionsProps): React.ReactElement {
  const { options, setOption } = useModelOptions(model.id);

  if (model.customOptions.length === 0) {
    return (
      <div className="text-sm text-slate-500 italic">
        No custom options available for this model
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Settings2 className="w-4 h-4 text-slate-500" />
        <h4 className="text-sm font-medium text-slate-300">
          {model.name} Options
        </h4>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {model.customOptions.map((option) => (
          <OptionControl
            key={option.id}
            option={option}
            value={options[option.id] ?? option.default}
            onChange={(value) => setOption(option.id, value)}
          />
        ))}
      </div>
    </div>
  );
}

interface OptionControlProps {
  option: ModelOption;
  value: string | number | boolean;
  onChange: (value: string | number | boolean) => void;
}

function OptionControl({ option, value, onChange }: OptionControlProps): React.ReactElement {
  switch (option.type) {
    case 'select':
      return (
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-400">
            {option.name}
          </label>
          <select
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          >
            {option.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">{option.description}</p>
        </div>
      );

    case 'number':
      return (
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-400">
            {option.name}: {value}
          </label>
          <input
            type="range"
            min={option.min}
            max={option.max}
            step={option.step}
            value={Number(value)}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
          <p className="text-xs text-slate-500">{option.description}</p>
        </div>
      );

    case 'boolean':
      return (
        <div className="flex items-start gap-3">
          <button
            onClick={() => onChange(!value)}
            className={`relative w-11 h-6 rounded-full transition-colors ${
              value ? 'bg-emerald-600' : 'bg-slate-600'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                value ? 'left-6' : 'left-1'
              }`}
            />
          </button>
          <div>
            <label className="text-sm font-medium text-slate-300">
              {option.name}
            </label>
            <p className="text-xs text-slate-500">{option.description}</p>
          </div>
        </div>
      );

    case 'text':
      return (
        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-400">
            {option.name}
          </label>
          <input
            type="text"
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
          <p className="text-xs text-slate-500">{option.description}</p>
        </div>
      );

    default:
      return <></>;
  }
}

interface AllModelOptionsProps {
  modelIds: string[];
  models: ModelConfig[];
}

export function AllModelOptions({ modelIds, models }: AllModelOptionsProps): React.ReactElement {
  const selectedModels = models.filter(m => modelIds.includes(m.id) && m.customOptions.length > 0);

  if (selectedModels.length === 0) {
    return <></>;
  }

  return (
    <div className="space-y-6 pt-4 border-t border-slate-700">
      <h3 className="text-lg font-semibold text-white">
        Model-Specific Options
      </h3>
      
      {selectedModels.map((model) => (
        <div key={model.id} className="p-4 bg-slate-800/50 rounded-xl">
          <ModelOptions model={model} />
        </div>
      ))}
    </div>
  );
}
