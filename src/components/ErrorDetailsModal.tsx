import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import type { ErrorDetails } from '../types';
import { getModel, getProvider } from '../providers/registry';

export interface ErrorDetailsModalProps {
  modelId: string;
  error: string;
  errorDetails?: ErrorDetails;
  onClose: () => void;
}

export function ErrorDetailsModal({
  modelId,
  error,
  errorDetails,
  onClose,
}: ErrorDetailsModalProps): React.ReactElement | null {
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);

  const model = getModel(modelId);
  const provider = model ? getProvider(model.providerId) : null;

  useEffect(() => {
    setMounted(true);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const copyError = async () => {
    const errorInfo = {
      model: modelId,
      error,
      details: errorDetails,
    };
    await navigator.clipboard.writeText(JSON.stringify(errorInfo, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatJson = (data: unknown): string => {
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  };

  if (!mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-w-2xl w-full max-h-[80vh] bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-900/50 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Generation Failed</h2>
              <p className="text-sm text-slate-400">
                {model?.name || modelId} • {provider?.config.name || 'Unknown'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[calc(80vh-8rem)] space-y-4">
          {/* Error Message */}
          <div className="p-4 bg-red-900/20 border border-red-800/50 rounded-lg">
            <h3 className="text-sm font-medium text-red-400 mb-2">Error Message</h3>
            <p className="text-white font-mono text-sm break-words">{error}</p>
          </div>

          {/* Error Code & Status */}
          {errorDetails && (errorDetails.code || errorDetails.status) && (
            <div className="grid grid-cols-2 gap-4">
              {errorDetails.code && (
                <div className="p-3 bg-slate-800 rounded-lg">
                  <h3 className="text-xs font-medium text-slate-400 mb-1">Error Code</h3>
                  <p className="text-white font-mono text-sm">{errorDetails.code}</p>
                </div>
              )}
              {errorDetails.status && (
                <div className="p-3 bg-slate-800 rounded-lg">
                  <h3 className="text-xs font-medium text-slate-400 mb-1">Status</h3>
                  <p className="text-white font-mono text-sm">{errorDetails.status}</p>
                </div>
              )}
            </div>
          )}

          {/* Raw Response */}
          {errorDetails?.rawResponse && (
            <div className="p-4 bg-slate-800 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-slate-400">Raw Response</h3>
                <button
                  onClick={copyError}
                  className="flex items-center gap-1.5 px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="text-xs text-slate-300 font-mono bg-slate-900 p-3 rounded overflow-x-auto max-h-64 overflow-y-auto whitespace-pre-wrap break-words">
                {formatJson(errorDetails.rawResponse)}
              </pre>
            </div>
          )}

          {/* Troubleshooting Tips */}
          <div className="p-4 bg-slate-800/50 rounded-lg">
            <h3 className="text-sm font-medium text-slate-400 mb-2">Troubleshooting</h3>
            <ul className="text-sm text-slate-300 space-y-1.5 list-disc list-inside">
              {errorDetails?.code === 404 && (
                <li>The model may not be available in your region or API version</li>
              )}
              {errorDetails?.code === 400 && (
                <li>Check if your request parameters are valid for this model</li>
              )}
              {errorDetails?.code === 401 && (
                <li>Your API key may be invalid or expired</li>
              )}
              {errorDetails?.code === 429 && (
                <li>Rate limit exceeded. Wait a moment and try again</li>
              )}
              {errorDetails?.code === 500 && (
                <li>Server error. Try again in a few moments</li>
              )}
              <li>Verify your API key is set correctly in Settings</li>
              <li>Check if the model supports the selected options</li>
              <li>Try a different resolution or aspect ratio</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
