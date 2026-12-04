// Loads data from the API and gives back { data, error, loading, reload }.
// Pages use it instead of repeating the same useEffect + useState code.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () => api.get(path).then((result) => { setData(result); setError(''); }).catch((err) => setError(err.message)),
    [path],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading: data === null && !error, reload };
}
