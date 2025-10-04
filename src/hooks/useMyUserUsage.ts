import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface MyUserUsageData {
  credits_used: number;
  last_updated: string;
}

export interface UseMyUserUsageReturn {
  data: MyUserUsageData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useMyUserUsage(orgId: string | null, userId: string | null, refreshToken?: string | number): UseMyUserUsageReturn {
  const [data, setData] = useState<MyUserUsageData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMyUserUsage = useCallback(async () => {
    if (!orgId || !userId) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const { data: usageData, error: queryError } = await supabase
        .from('v_user_usage')
        .select('credits_used, last_updated')
        .eq('org_id', orgId)
        .eq('user_id', userId)
        .maybeSingle();

      if (queryError && queryError.code !== 'PGRST116') {
        throw queryError;
      }

      // Coalesce missing row to zeros
      setData(usageData || {
        credits_used: 0,
        last_updated: new Date().toISOString()
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch user usage';
      setError(errorMessage);
      console.warn('User usage query failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [orgId, userId]);

  // Initial fetch and refetch on dependencies or refreshToken change
  useEffect(() => {
    fetchMyUserUsage();
  }, [fetchMyUserUsage, refreshToken]);

  const refetch = useCallback(async () => {
    await fetchMyUserUsage();
  }, [fetchMyUserUsage]);

  return {
    data,
    isLoading,
    error,
    refetch,
  };
}