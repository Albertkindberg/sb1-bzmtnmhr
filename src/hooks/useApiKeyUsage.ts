import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export interface ApiKeyUsageData {
  api_key_id: string;
  api_key_label: string;
  credits_used: number;
  last_updated: string;
}

export interface UseApiKeyUsageReturn {
  data: ApiKeyUsageData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApiKeyUsage(orgId: string | null, refreshToken?: string | number): UseApiKeyUsageReturn {
  const [data, setData] = useState<ApiKeyUsageData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchApiKeyUsage = useCallback(async () => {
    if (!orgId) {
      setData([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const { data: usageData, error: queryError } = await supabase
        .from('api_key_usage_counters')
        .select(`
          api_key_id,
          org_id,
          credits_used,
          last_updated,
          api_keys:api_key_id ( label )
        `)
        .eq('org_id', orgId)
        .order('last_updated', { ascending: false });

      if (queryError && queryError.code !== 'PGRST116') {
        throw queryError;
      }

      const mappedData = (usageData || []).map(r => ({
        api_key_id: r.api_key_id,
        api_key_label: r.api_keys?.label ?? 'Unnamed Key',
        credits_used: r.credits_used,
        last_updated: r.last_updated,
      }));

      setData(mappedData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch API key usage';
      setError(errorMessage);
      console.warn('API key usage query failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [orgId]);

  // Initial fetch and refetch on orgId or refreshToken change
  useEffect(() => {
    fetchApiKeyUsage();
  }, [fetchApiKeyUsage, refreshToken]);

  const refetch = useCallback(async () => {
    await fetchApiKeyUsage();
  }, [fetchApiKeyUsage]);

  return {
    data,
    isLoading,
    error,
    refetch,
  };
}