'use client';

import { useQuery } from '@tanstack/react-query';
import { V2_FEATURE_FLAG_KEYS } from '@utsavly/shared';
import { apiFetch } from './api';

export type V2FeatureFlagKey = (typeof V2_FEATURE_FLAG_KEYS)[keyof typeof V2_FEATURE_FLAG_KEYS];
export type V2FeatureFlagsMap = Record<V2FeatureFlagKey, boolean>;

export const DEFAULT_V2_FEATURE_FLAGS: V2FeatureFlagsMap = {
  'v2.culturalDecoupling': false,
  'v2.planningV2': false,
  'v2.manualVendors': false,
  'v2.strictEntitlements': false,
  'v2.contactInbox': false,
  'v2.budgetCalculator': false,
  'v2.expenseLedger': false,
  'v2.liveBilling': false,
  'v2.agencyWorkspace': false,
  'v2.marketplace': false,
  'v2.automation': false,
  'v2.aiAssistant': false,
};

export function useV2FeatureFlags(): V2FeatureFlagsMap {
  const { data } = useQuery({
    queryKey: ['v2-feature-flags'],
    queryFn: () => apiFetch<V2FeatureFlagsMap>('/public/feature-flags', { skipAuth: true }),
    staleTime: 30_000,
    retry: false,
  });

  return {
    ...DEFAULT_V2_FEATURE_FLAGS,
    ...(data || {}),
  };
}
