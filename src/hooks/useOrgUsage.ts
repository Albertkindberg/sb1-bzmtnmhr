import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface OrgUsageData {
  credits_used: number;
  last_updated: string;
}

export interface UseOrgUsageReturn {
  credits: number;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useOrgUsage(orgId: string | null, refreshToken?: string | number): UseOrgUsageReturn {
  const [data, setData] = useState<OrgUsageData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrgUsage = useCallback(async () => {
    if (!orgId) {
      setData(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const { data: usageData, error: queryError } = await supabase
        .from('v_org_usage')
        .select('credits_used, last_updated')
        .eq('org_id', orgId)
        .single();

      if (queryError) {
        throw queryError;
      }

      setData(usageData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch organization usage';
      setError(errorMessage);
      console.warn('Organization usage query failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [orgId]);

  // Initial fetch and refetch on orgId or refreshToken change
  useEffect(() => {
    fetchOrgUsage();
  }, [fetchOrgUsage, refreshToken]);

  const refetch = useCallback(async () => {
    await fetchOrgUsage();
  }, [fetchOrgUsage]);

  return {
    credits: data?.credits_used ?? 0,
    isLoading,
    error,
    refetch,
  };
}