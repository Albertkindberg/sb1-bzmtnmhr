import { useState, useEffect } from 'react';
import { usageRefresh } from '../lib/usageRefresh';

export function useUsageRefresh(): number {
  const [token, setToken] = useState(usageRefresh.getToken());

  useEffect(() => {
    const unsubscribe = usageRefresh.subscribe(setToken);
    return unsubscribe;
  }, []);

  return token;
}