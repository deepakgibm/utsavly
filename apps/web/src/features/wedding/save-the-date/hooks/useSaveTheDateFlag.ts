'use client';

import { useQuery } from '@tanstack/react-query';
import { isSaveTheDateBuildFlagEnabled } from '../config';
import { saveTheDateApi } from '../services/saveTheDateApi';

/**
 * Runtime-aware feature flag hook.
 * Checks GET /api/v1/save-the-date/status so staging/prod can toggle the flag
 * cleanly without rebuilding the frontend image.
 * Defaults to false when disabled or unreachable.
 */
export function useSaveTheDateFlag() {
  const buildEnabled = isSaveTheDateBuildFlagEnabled();
  const { data, isLoading } = useQuery({
    queryKey: ['save-the-date-feature-status'],
    queryFn: () => saveTheDateApi.getStatus(),
    staleTime: 60_000,
    retry: false,
  });

  const enabled = data ? Boolean(data.enabled) : buildEnabled;
  return { enabled, isLoading };
}
