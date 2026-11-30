import { useCallback, useEffect, useState } from 'react';

type Params = Record<string, string | undefined>;

function read(keys: readonly string[]): Params {
  const search = new URLSearchParams(window.location.search);
  return Object.fromEntries(keys.map((k) => [k, search.get(k) ?? undefined]));
}

/**
 * 주소의 쿼리(?tab=…&team=…)를 화면 상태로 써요.
 * - 값을 바꾸면 주소가 바뀌고 방문 기록이 쌓여서, 새로고침·링크 공유·뒤로 가기가 그대로 동작해요.
 * - 정적 배포(GitHub Pages)라 경로(/my-tasks/manage) 대신 쿼리를 써요. 경로는 새로고침하면 404가 나요.
 * - 기본값과 같은 값은 주소에서 빼서 깔끔하게 둬요.
 */
export function useUrlState<K extends string>(keys: readonly K[], defaults: Partial<Record<K, string>> = {}) {
  const [params, setParams] = useState(() => read(keys) as Partial<Record<K, string>>);

  useEffect(() => {
    const onPop = () => setParams(read(keys) as Partial<Record<K, string>>);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // keys·defaults는 진입점에서 고정값으로 넘겨서 처음 한 번만 등록해요
  }, []);

  const update = useCallback(
    (next: Partial<Record<K, string | undefined>>, path?: string, options?: { replace?: boolean }) => {
      const url = new URL(path ?? window.location.href, window.location.href);
      for (const [k, v] of Object.entries(next) as [K, string | undefined][]) {
        if (v === undefined || v === defaults[k]) url.searchParams.delete(k);
        else url.searchParams.set(k, v);
      }
      if (url.href === window.location.href) return;
      // replace: 방문 기록을 쌓지 않고 지금 칸만 바꿔요 (팝업 안 탭 바꾸기 · 팝업 닫기)
      if (options?.replace) window.history.replaceState(null, '', url);
      else window.history.pushState(null, '', url);
      setParams(read(keys) as Partial<Record<K, string>>);
    },
    [],
  );

  return [params, update] as const;
}
