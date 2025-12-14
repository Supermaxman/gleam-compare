import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Clock, 
  Trash2, 
  Image as ImageIcon,
  ChevronRight,
  Loader2,
  Database,
  RotateCcw
} from 'lucide-react';
import { useHistory, useSession } from '../hooks/useHistory';
import type { ComparisonSession } from '../types';
import { ResultsGrid } from '../components/ResultsGrid';

export function HistoryPage(): React.ReactElement {
  const { sessions, isLoading, stats, deleteSession, clearHistory, isDeleting } = useHistory();
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const { session: selectedSession, isLoading: isLoadingSession } = useSession(selectedSessionId);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            History
          </h1>
          <p className="mt-1 text-slate-400 text-sm">
            View and revisit your previous comparisons
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="flex items-center gap-2">
            {showClearConfirm ? (
              <div className="flex items-center gap-2 bg-red-950/50 px-3 py-1.5 rounded-lg border border-red-900/50">
                <span className="text-xs text-red-400">Clear all?</span>
                <button
                  onClick={() => {
                    clearHistory();
                    setShowClearConfirm(false);
                    setSelectedSessionId(null);
                  }}
                  className="px-2 py-0.5 text-xs bg-red-600 text-white rounded hover:bg-red-500"
                >
                  Yes
                </button>
                <button
                  onClick={() => setShowClearConfirm(false)}
                  className="px-2 py-0.5 text-xs bg-slate-700 text-slate-300 rounded hover:bg-slate-600"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-400 hover:bg-red-950/50 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-900 rounded-lg border border-slate-800 p-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-500" />
              <div>
                <p className="text-lg font-bold text-white">{stats.totalSessions}</p>
                <p className="text-xs text-slate-500">Sessions</p>
              </div>
            </div>
          </div>
          <div className="bg-slate-900 rounded-lg border border-slate-800 p-3">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-blue-500" />
              <div>
                <p className="text-lg font-bold text-white">{stats.totalImages}</p>
                <p className="text-xs text-slate-500">Images</p>
              </div>
            </div>
          </div>
          {stats.oldestSession && (
            <div className="bg-slate-900 rounded-lg border border-slate-800 p-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <div>
                  <p className="text-sm font-medium text-white">{formatRelativeTime(stats.oldestSession)}</p>
                  <p className="text-xs text-slate-500">Oldest</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Content */}
      {sessions.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto mb-3">
            <Clock className="w-6 h-6 text-slate-600" />
          </div>
          <h3 className="text-sm font-medium text-white">
            No history yet
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Your comparison sessions will appear here
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-500 transition-colors"
          >
            Start Comparing
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Session list */}
          <div className="space-y-2">
            <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wider px-1">
              Sessions
            </h3>
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
              {sessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  isSelected={selectedSessionId === session.id}
                  onSelect={() => setSelectedSessionId(session.id)}
                  onDelete={() => {
                    deleteSession(session.id);
                    if (selectedSessionId === session.id) {
                      setSelectedSessionId(null);
                    }
                  }}
                  isDeleting={isDeleting}
                  formatRelativeTime={formatRelativeTime}
                />
              ))}
            </div>
          </div>

          {/* Session details */}
          <div className="lg:col-span-2">
            {selectedSessionId ? (
              isLoadingSession ? (
                <div className="flex items-center justify-center py-16 bg-slate-900 rounded-xl border border-slate-800">
                  <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                </div>
              ) : selectedSession ? (
                <SessionDetails session={selectedSession} formatDate={formatDate} />
              ) : (
                <div className="flex items-center justify-center py-16 bg-slate-900 rounded-xl border border-slate-800">
                  <p className="text-slate-500 text-sm">Session not found</p>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center py-16 bg-slate-900 rounded-xl border border-slate-800">
                <ImageIcon className="w-8 h-8 text-slate-700 mb-2" />
                <p className="text-slate-500 text-sm">
                  Select a session to view details
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface SessionCardProps {
  session: ComparisonSession;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  isDeleting: boolean;
  formatRelativeTime: (ts: number) => string;
}

function SessionCard({
  session,
  isSelected,
  onSelect,
  onDelete,
  isDeleting,
  formatRelativeTime,
}: SessionCardProps): React.ReactElement {
  const successCount = session.results.filter(r => !r.error).length;
  const errorCount = session.results.filter(r => r.error).length;

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left p-3 rounded-lg border transition-colors ${
        isSelected
          ? 'border-emerald-600/50 bg-emerald-950/30'
          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-white line-clamp-2">
            {session.prompt}
          </p>
          <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-500">
            <span>{formatRelativeTime(session.timestamp)}</span>
            <span>•</span>
            <span className="capitalize">{session.mode.replace('-', ' ')}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1.5">
            {successCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-emerald-900/50 text-emerald-400 rounded">
                {successCount} ok
              </span>
            )}
            {errorCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium bg-red-900/50 text-red-400 rounded">
                {errorCount} fail
              </span>
            )}
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          disabled={isDeleting}
          className="p-1 text-slate-600 hover:text-red-400 hover:bg-red-950/50 rounded transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </button>
  );
}

interface SessionDetailsProps {
  session: ComparisonSession;
  formatDate: (ts: number) => string;
}

function SessionDetails({ session, formatDate }: SessionDetailsProps): React.ReactElement {
  const totalCost = session.results.reduce((sum, r) => sum + r.estimatedCost, 0);
  const avgTime = session.results.length > 0
    ? session.results.reduce((sum, r) => sum + r.generationTimeMs, 0) / session.results.length
    : 0;

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white">
              {session.prompt}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {formatDate(session.timestamp)} • {session.mode.replace('-', ' ')} • {session.size.label}
            </p>
          </div>
          <Link
            to={`/?prompt=${encodeURIComponent(session.prompt)}&mode=${session.mode}`}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Redo
          </Link>
        </div>

        {session.negativePrompt && (
          <p className="mt-2 text-xs text-slate-500">
            <span className="font-medium">Negative:</span> {session.negativePrompt}
          </p>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 mt-3 text-xs">
          <div>
            <span className="text-slate-500">Cost:</span>
            <span className="ml-1 font-medium text-white">${totalCost.toFixed(4)}</span>
          </div>
          <div>
            <span className="text-slate-500">Avg:</span>
            <span className="ml-1 font-medium text-white">{(avgTime / 1000).toFixed(1)}s</span>
          </div>
          <div>
            <span className="text-slate-500">Models:</span>
            <span className="ml-1 font-medium text-white">{session.selectedModels.length}</span>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="p-4">
        <ResultsGrid results={session.results} prompt={session.prompt} />
      </div>
    </div>
  );
}
