import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type UserPlan = 'free' | 'bulk' | 'bulk_api';

export function useUserPlan(user: User | null) {
  const [plan, setPlan] = useState<UserPlan>('free');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserPlan = async () => {
      if (!user) {
        setPlan('free');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Try to use 'me' view first, fallback to profiles
        let { data, error: viewError } = await supabase
          .from('me')
          .select('plan')
          .single();

        if (viewError) {
          // Fallback to profiles table
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('plan')
            .eq('id', user.id)
            .single();

          if (profileError) {
            throw profileError;
          }
          data = profileData;
        }

        setPlan(data?.plan || 'free');
      } catch (err) {
        console.error('Failed to fetch user plan:', err);
        setError('Failed to load user plan');
        setPlan('free'); // Default to free on error
      } finally {
        setLoading(false);
      }
    };

    fetchUserPlan();
  }, [user]);

  return { plan, loading, error };
}