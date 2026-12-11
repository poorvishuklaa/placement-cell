import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../api/client.js';

/** Small data-fetching hook: const { data, loading, error, reload } = useFetch('/drives', { status }) */
export function useFetch(url, params) {
  const key = JSON.stringify(params ?? {});
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const load = useCallback(
    async (signal) => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const res = await api.get(url, { params: JSON.parse(key), signal });
        setState({ data: res.data, loading: false, error: null });
      } catch (err) {
        if (err.name !== 'CanceledError') setState({ data: null, loading: false, error: errorMessage(err) });
      }
    },
    [url, key],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return { ...state, reload: () => load() };
}
