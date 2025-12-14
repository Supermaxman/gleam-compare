import { Loader2, CheckCircle, XCircle, Clock } from 'lucide-react';
import type { StreamingProgress } from '../types';
import { getModel } from '../providers/registry';

interface GenerationProgressProps {
  progress: StreamingProgress[];
}

export function GenerationProgress({ progress }: GenerationProgressProps): React.ReactElement {
  if (progress.length === 0) return <></>;

  return (
    <div className="space-y-3">
      {progress.map((p) => (
        <ProgressItem key={p.modelId} progress={p} />
      ))}
    </div>
  );
}

interface ProgressItemProps {
  progress: StreamingProgress;
}

function ProgressItem({ progress }: ProgressItemProps): React.ReactElement {
  const model = getModel(progress.modelId);
  const modelName = model?.name || progress.modelId;

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <StatusIcon status={progress.status} />
          <span className="font-medium text-white">
            {modelName}
          </span>
        </div>
        <span className="text-sm text-slate-400">
          {progress.progress}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${
            progress.status === 'error'
              ? 'bg-red-500'
              : progress.status === 'complete'
              ? 'bg-emerald-500'
              : 'bg-gradient-to-r from-emerald-500 to-teal-500'
          }`}
          style={{ width: `${progress.progress}%` }}
        />
        
        {/* Shimmer effect for generating state */}
        {progress.status === 'generating' && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer" />
        )}
      </div>

      {progress.message && (
        <p className={`mt-2 text-sm ${
          progress.status === 'error'
            ? 'text-red-400'
            : 'text-slate-500'
        }`}>
          {progress.message}
        </p>
      )}
    </div>
  );
}

function StatusIcon({ status }: { status: StreamingProgress['status'] }): React.ReactElement {
  switch (status) {
    case 'pending':
      return <Clock className="w-5 h-5 text-slate-400" />;
    case 'generating':
      return <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />;
    case 'complete':
      return <CheckCircle className="w-5 h-5 text-emerald-500" />;
    case 'error':
      return <XCircle className="w-5 h-5 text-red-500" />;
  }
}

// Loading skeleton for results
export function ResultsSkeleton({ count }: { count: number }): React.ReactElement {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden"
        >
          <div className="aspect-square bg-slate-700 animate-pulse" />
          <div className="p-4 space-y-3">
            <div className="h-4 bg-slate-700 rounded animate-pulse w-3/4" />
            <div className="h-3 bg-slate-700 rounded animate-pulse w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
