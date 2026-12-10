'use client';

import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../components/admin-ui';

export function useAdminQuery<T>(query: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let active = true;

    async function execute() {
      try {
        const result = await query();
        if (active) {
          setData(result);
          setError(null);
        }
      } catch (caught) {
        if (active) setError(getErrorMessage(caught));
      } finally {
        if (active) setLoading(false);
      }
    }

    void execute();
    return () => {
      active = false;
    };
  }, [query, refreshVersion]);

  const reload = useCallback(() => {
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }, []);

  return { data, error, loading, reload };
}
