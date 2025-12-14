import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { ComparisonSession } from '../types';
import {
  getAllSessions,
  getSession,
  saveSession,
  deleteSession,
  clearAllHistory,
  getHistoryStats,
} from '../stores/history';

export function useHistory() {
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery({
    queryKey: ['history', 'sessions'],
    queryFn: getAllSessions,
    staleTime: 1000 * 60, // 1 minute
  });

  const statsQuery = useQuery({
    queryKey: ['history', 'stats'],
    queryFn: getHistoryStats,
    staleTime: 1000 * 60,
  });

  const saveSessionMutation = useMutation({
    mutationFn: saveSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: deleteSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  const clearHistoryMutation = useMutation({
    mutationFn: clearAllHistory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  return {
    sessions: sessionsQuery.data || [],
    isLoading: sessionsQuery.isLoading,
    error: sessionsQuery.error,
    stats: statsQuery.data,
    saveSession: saveSessionMutation.mutate,
    deleteSession: deleteSessionMutation.mutate,
    clearHistory: clearHistoryMutation.mutate,
    isSaving: saveSessionMutation.isPending,
    isDeleting: deleteSessionMutation.isPending,
  };
}

export function useSession(sessionId: string | null) {
  const query = useQuery({
    queryKey: ['history', 'session', sessionId],
    queryFn: () => (sessionId ? getSession(sessionId) : Promise.resolve(undefined)),
    enabled: !!sessionId,
  });

  return {
    session: query.data,
    isLoading: query.isLoading,
    error: query.error,
  };
}

export function useSessionPreview(session: ComparisonSession) {
  // Get first successful result image for preview
  const firstResult = session.results.find(r => !r.error);
  return {
    previewImageUrl: firstResult?.imageBase64
      ? `data:image/png;base64,${firstResult.imageBase64}`
      : null,
    resultCount: session.results.length,
    successCount: session.results.filter(r => !r.error).length,
    errorCount: session.results.filter(r => r.error).length,
  };
}
