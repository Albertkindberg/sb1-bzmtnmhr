import { useState, useEffect, useCallback } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface OrgContext {
  orgId: string | null;
  orgName: string | null;
  loading: boolean;
  error: string | null;
}

export function useOrgContext(user: User | null): OrgContext {
  const [orgContext, setOrgContext] = useState<OrgContext>({
    orgId: null,
    orgName: null,
    loading: true,
    error: null,
  });

  const fetchOrgContext = useCallback(async () => {
    if (!user) {
      setOrgContext({
        orgId: null,
        orgName: null,
        loading: false,
        error: null,
      });
      return;
    }

    try {
      setOrgContext(prev => ({ ...prev, loading: true, error: null }));

      // Get the user's organization from my_org_overview view
      const { data, error: queryError } = await supabase
        .from('my_org_overview')
        .select('org_id, org_name')
        .limit(1)
        .maybeSingle();

      if (queryError && queryError.code !== 'PGRST116') {
        throw queryError;
      }

      setOrgContext({
        orgId: data?.org_id || null,
        orgName: data?.org_name || null,
        loading: false,
        error: null,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch organization context';
      setOrgContext({
        orgId: null,
        orgName: null,
        loading: false,
        error: errorMessage,
      });
      console.warn('Organization context query failed:', err);
    }
  }, [user]);

  useEffect(() => {
    fetchOrgContext();
  }, [fetchOrgContext]);

  return orgContext;
}