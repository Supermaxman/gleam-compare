import { useState, useRef, useCallback } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';

interface ImageUploadProps {
  image: string | null;
  onImageChange: (base64: string | null) => void;
  disabled?: boolean;
}

export function ImageUpload({ image, onImageChange, disabled }: ImageUploadProps): React.ReactElement {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        onImageChange(result);
      };
      reader.readAsDataURL(file);
    },
    [onImageChange]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const clearImage = useCallback(() => {
    onImageChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [onImageChange]);

  if (image) {
    return (
      <div className="relative">
        <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-800">
          <img
            src={image}
            alt="Source"
            className="w-full h-64 object-contain"
          />
          <button
            onClick={clearImage}
            disabled={disabled}
            className="absolute top-2 right-2 p-2 rounded-lg bg-black/50 text-white hover:bg-black/70 transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-500 text-center">
          Source image for image-to-image generation
        </p>
      </div>
    );
  }

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`relative rounded-xl border-2 border-dashed transition-all ${
        isDragging
          ? 'border-emerald-500 bg-emerald-900/20'
          : 'border-slate-600 hover:border-emerald-500'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        disabled={disabled}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
          isDragging
            ? 'bg-emerald-900/50'
            : 'bg-slate-800'
        }`}>
          {isDragging ? (
            <ImageIcon className="w-8 h-8 text-emerald-500" />
          ) : (
            <Upload className="w-8 h-8 text-slate-400" />
          )}
        </div>
        
        <p className="text-sm font-medium text-slate-300">
          {isDragging ? 'Drop image here' : 'Upload source image'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Drag and drop or click to select
        </p>
      </div>
    </div>
  );
}
