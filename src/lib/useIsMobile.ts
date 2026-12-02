import { useSyncExternalStore } from 'react';

/** README "화면 폭"의 모바일 기준. CSS의 `@media (max-width: 1023px)`와 같은 값이에요 */
export const MOBILE_QUERY = '(max-width: 1023px)';

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/**
 * 지금 화면이 좁은 화면(1024 미만)인지. 창 크기가 바뀌면 다시 그려요.
 * 모양만 다르면 CSS 미디어 쿼리로 처리하고, 이 훅은 모바일에서 기능 자체를 빼야 할 때만 써요
 */
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false,
  );
}
