import { useState } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';

interface PromptInputProps {
  prompt: string;
  negativePrompt: string;
  onPromptChange: (prompt: string) => void;
  onNegativePromptChange: (negativePrompt: string) => void;
  disabled?: boolean;
}

export function PromptInput({
  prompt,
  negativePrompt,
  onPromptChange,
  onNegativePromptChange,
  disabled,
}: PromptInputProps): React.ReactElement {
  const [showNegative, setShowNegative] = useState(!!negativePrompt);

  const examplePrompts = [
    'A serene Japanese garden with cherry blossoms, koi pond, and traditional wooden bridge',
    'Futuristic cyberpunk city at night with neon lights and flying cars',
    'Cozy cabin in snowy mountains with warm fireplace glow through windows',
    'Underwater coral reef teeming with colorful tropical fish',
    'Steampunk clockwork owl with brass gears and glowing amber eyes',
  ];

  const setExamplePrompt = (example: string) => {
    onPromptChange(example);
  };

  return (
    <div className="space-y-4">
      {/* Main prompt */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-300">
          <Sparkles className="w-4 h-4" />
          Prompt
        </label>
        <div className="relative">
          <textarea
            value={prompt}
            onChange={e => onPromptChange(e.target.value)}
            disabled={disabled}
            placeholder="Describe the image you want to generate..."
            rows={4}
            className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
          {prompt && (
            <button
              onClick={() => onPromptChange('')}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-700 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Example prompts */}
      {!prompt && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">Try an example:</p>
          <div className="flex flex-wrap gap-2">
            {examplePrompts.slice(0, 3).map((example, i) => (
              <button
                key={i}
                onClick={() => setExamplePrompt(example)}
                disabled={disabled}
                className="px-3 py-1.5 text-xs bg-slate-800 text-slate-400 rounded-lg hover:bg-slate-700 hover:text-slate-300 transition-colors truncate max-w-[200px] disabled:opacity-50"
              >
                {example.slice(0, 40)}...
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Negative prompt toggle */}
      {!showNegative && (
        <button
          onClick={() => setShowNegative(true)}
          className="text-sm text-emerald-400 hover:text-emerald-300 font-medium"
        >
          + Add negative prompt
        </button>
      )}

      {/* Negative prompt */}
      {showNegative && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-slate-300">
              Negative Prompt
            </label>
            <button
              onClick={() => {
                setShowNegative(false);
                onNegativePromptChange('');
              }}
              className="text-xs text-slate-500 hover:text-slate-300"
            >
              Remove
            </button>
          </div>
          <textarea
            value={negativePrompt}
            onChange={e => onNegativePromptChange(e.target.value)}
            disabled={disabled}
            placeholder="Things to avoid in the generated image..."
            rows={2}
            className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>
      )}
    </div>
  );
}
