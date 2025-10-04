import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useOrgContext } from './useOrgContext';

export interface UsageStats {
  creditsUsed: number;
  creditsLimit: number;
}

export interface UsageTrackingHook {
  usageStats: UsageStats | null;
  loading: boolean;
  error: string | null;
  checkLimits: (creditsToUse: number) => { canProceed: boolean; error?: string };
  incrementUsage: (creditsUsed: number) => Promise<void>;
  refreshUsage: () => Promise<void>;
}

export function useUsageTracking(user: User | null): UsageTrackingHook {
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { orgId } = useOrgContext();

  const fetchUsageStats = useCallback(async () => {
    if (!user || !orgId) {
      setUsageStats(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: queryError } = await supabase
        .from('user_usage_counters')
        .select('credits_used')
        .eq('org_id', orgId)
        .eq('user_id', user.id)
        .single();

      if (queryError) {
        throw queryError;
      }

      if (data) {
        setUsageStats({
          creditsUsed: Number(data.credits_used) || 0,
          creditsLimit: 20000, // Default limit
        });
      } else {
        // No usage record exists yet, set defaults
        setUsageStats({
          creditsUsed: 0,
          creditsLimit: 20000,
        });
      }
    } catch (err) {
      console.error('Failed to fetch usage stats:', err);
      setError('Failed to load usage statistics');
    } finally {
      setLoading(false);
    }
  }, [user, orgId]);

  // Fetch usage stats on user change
  useEffect(() => {
    fetchUsageStats();
  }, [fetchUsageStats]);

  const checkLimits = useCallback((creditsToUse: number) => {
    if (!usageStats) {
      return { canProceed: false, error: 'Usage statistics not loaded' };
    }

    const newCreditsTotal = usageStats.creditsUsed + creditsToUse;

    if (newCreditsTotal > usageStats.creditsLimit) {
      return {
        canProceed: false,
        error: `This would exceed your credit limit. You have ${usageStats.creditsLimit - usageStats.creditsUsed} credits remaining this month.`
      };
    }

    return { canProceed: true };
  }, [usageStats]);

  const incrementUsage = useCallback(async (creditsUsed: number) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    try {
      const { error: rpcError } = await supabase.rpc('increment_usage', {
        p_user_id: user.id,
        p_credits: creditsUsed
      });

      if (rpcError) {
        throw rpcError;
      }

      // Update local state to reflect the changes
      if (usageStats) {
        setUsageStats({
          ...usageStats,
          creditsUsed: usageStats.creditsUsed + creditsUsed,
        });
      }
    } catch (err) {
      console.error('Failed to increment usage:', err);
      throw new Error('Failed to update usage statistics');
    }
  }, [user, usageStats]);

  const refreshUsage = useCallback(async () => {
    await fetchUsageStats();
  }, [fetchUsageStats]);

  return {
    usageStats,
    loading,
    error,
    checkLimits,
    incrementUsage,
    refreshUsage,
  };
}