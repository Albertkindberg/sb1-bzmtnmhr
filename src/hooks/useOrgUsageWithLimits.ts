import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface OrgUsageWithLimitsData {
  org_id: string;
  credits_used: number;
  credit_limit: number;
  status: 'ok' | 'near' | 'over';
  last_updated: string;
  cycle_started_at: string;
}

export interface UseOrgUsageWithLimitsReturn {
  data: OrgUsageWithLimitsData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  pctCredits: number;
  remainingCredits: number;
}

export function useOrgUsageWithLimits(orgId: string | null, refreshToken?: string | number): UseOrgUsageWithLimitsReturn {
  const [data, setData] = useState<OrgUsageWithLimitsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrgUsageWithLimits = useCallback(async () => {
    if (!orgId) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const { data: usageData, error: queryError } = await supabase
        .from('v_org_usage_with_limits')
        .select('org_id, credits_used, credit_limit, status, last_updated, cycle_started_at')
        .eq('org_id', orgId)
        .maybeSingle();

      if (queryError && queryError.code !== 'PGRST116') {
        throw queryError;
      }

      setData(usageData || null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch organization usage with limits';
      setError(errorMessage);
      console.warn('Organization usage with limits query failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [orgId]);

  // Initial fetch and refetch on orgId or refreshToken change
  useEffect(() => {
    fetchOrgUsageWithLimits();
  }, [fetchOrgUsageWithLimits, refreshToken]);

  const refetch = useCallback(async () => {
    await fetchOrgUsageWithLimits();
  }, [fetchOrgUsageWithLimits]);

  // Calculate percentages and remaining amounts
  const pctCredits = data ? Math.min((data.credits_used / Math.max(data.credit_limit, 1)) * 100, 100) : 0;
  const remainingCredits = data ? Math.max(data.credit_limit - data.credits_used, 0) : 0;

  return {
    data,
    isLoading,
    error,
    refetch,
    pctCredits,
    remainingCredits,
  };
}