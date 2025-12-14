import type { ModelOption } from '../types';
import { getModelOptions, saveModelOptions } from '../stores/settings';
import { useState, useEffect } from 'react';

export interface ModelOptionEditorProps {
  modelId: string;
  options: ModelOption[];
}

export function ModelOptionEditor({ modelId, options }: ModelOptionEditorProps): React.ReactElement {
  const [values, setValues] = useState<Record<string, string | number | boolean>>({});

  useEffect(() => {
    const saved = getModelOptions(modelId);
    const initial: Record<string, string | number | boolean> = {};
    for (const opt of options) {
      initial[opt.id] = saved[opt.id] ?? opt.default;
    }
    setValues(initial);
  }, [modelId, options]);

  const updateValue = (optionId: string, value: string | number | boolean) => {
    const newValues = { ...values, [optionId]: value };
    setValues(newValues);
    saveModelOptions(modelId, newValues);
  };

  if (options.length === 0) return <></>;

  return (
    <div className="space-y-2">
      {options.map((option) => (
        <OptionInput
          key={option.id}
          option={option}
          value={values[option.id] ?? option.default}
          onChange={(val) => updateValue(option.id, val)}
        />
      ))}
    </div>
  );
}

interface OptionInputProps {
  option: ModelOption;
  value: string | number | boolean;
  onChange: (value: string | number | boolean) => void;
}

function OptionInput({ option, value, onChange }: OptionInputProps): React.ReactElement {
  switch (option.type) {
    case 'select':
      return (
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            {option.name}
          </label>
          <select
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-2 py-1.5 text-sm bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {option.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      );

    case 'number':
      return (
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            {option.name}
          </label>
          <input
            type="number"
            value={Number(value)}
            min={option.min}
            max={option.max}
            step={option.step}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full px-2 py-1.5 text-sm bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      );

    case 'boolean':
      return (
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-emerald-500 focus:ring-emerald-500"
          />
          <span className="text-xs text-slate-300">{option.name}</span>
        </label>
      );

    case 'text':
    default:
      return (
        <div>
          <label className="block text-xs text-slate-400 mb-1">
            {option.name}
          </label>
          <input
            type="text"
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-2 py-1.5 text-sm bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      );
  }
}
