import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

/**
 * Loads data for the current page and viewer. The previous result stays
 * available while the next one loads, so lists do not flash empty.
 */
export const useApi = (path, params) => {
  const { sessionKey } = useAuth();
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  const query = JSON.stringify(params ?? {});
  const key = sessionKey && path && `${sessionKey} ${version} ${path} ${query}`;

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    api
      .get(path, { params: JSON.parse(query), signal: controller.signal })
      .then(({ data }) => setResult({ key, path, data, error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ key, path, data: null, error });
        }
      });
    return () => controller.abort();
  }, [key, path, query]);

  const setData = useCallback(
    (update) => setResult((r) => ({ ...r, data: update(r.data) })),
    [],
  );
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // Never show one page's data on another (e.g. lesson A while opening B).
  const samePath = result.path === path;
  return {
    data: samePath ? result.data : null,
    error: result.key === key ? result.error : null,
    loading: result.key !== key,
    setData,
    reload,
  };
};
