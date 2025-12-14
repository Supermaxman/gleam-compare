import { Check } from 'lucide-react';
import type { ImageSize } from '../types';

interface SizeSelectorProps {
  selectedSize: ImageSize;
  onSizeChange: (size: ImageSize) => void;
  disabled?: boolean;
}

const commonSizes: ImageSize[] = [
  { width: 1024, height: 1024, label: '1024×1024 (Square)' },
  { width: 1024, height: 1792, label: '1024×1792 (Portrait)' },
  { width: 1792, height: 1024, label: '1792×1024 (Landscape)' },
  { width: 512, height: 512, label: '512×512 (Small Square)' },
];

export function SizeSelector({ selectedSize, onSizeChange, disabled }: SizeSelectorProps): React.ReactElement {
  const isSelected = (size: ImageSize) => 
    size.width === selectedSize.width && size.height === selectedSize.height;

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-slate-300">
        Image Size
      </label>
      
      <div className="grid grid-cols-2 gap-2">
        {commonSizes.map((size) => (
          <button
            key={size.label}
            onClick={() => onSizeChange(size)}
            disabled={disabled}
            className={`relative flex items-center gap-3 p-3 rounded-lg border-2 text-left transition-all ${
              isSelected(size)
                ? 'border-emerald-500 bg-emerald-900/20'
                : 'border-slate-700 hover:border-slate-600'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {/* Aspect ratio preview */}
            <div
              className={`flex-shrink-0 rounded border ${
                isSelected(size)
                  ? 'border-emerald-500 bg-emerald-800'
                  : 'border-slate-600 bg-slate-700'
              }`}
              style={{
                width: size.width > size.height ? 32 : (32 * size.width) / size.height,
                height: size.height > size.width ? 32 : (32 * size.height) / size.width,
              }}
            />
            
            <div className="flex-1 min-w-0">
              <span className={`text-sm font-medium ${
                isSelected(size)
                  ? 'text-emerald-400'
                  : 'text-slate-300'
              }`}>
                {size.width}×{size.height}
              </span>
            </div>

            {isSelected(size) && (
              <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center">
                <Check className="w-3 h-3 text-white" />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
