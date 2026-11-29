/**
 * Google Analytics 4 맞춤 이벤트.
 * GA 태그는 빌드할 때만 들어가서(vite.config.ts) 로컬 개발 중에는 보내지 않고 콘솔에만 찍어요.
 *
 * ⚠️ 팀 이름 · 태스크 제목 · 공지 내용 · 이메일처럼 사용자가 입력한 글은 절대 넣지 마세요 (Google 정책 위반).
 *    "했다"는 사실과 개수 · 상태 값 · 탭 이름 같은 정해진 값만 보내요.
 *
 * 이벤트 목록과 의미는 README "Google Analytics" 섹션에 정리돼 있어요. 새 이벤트를 넣으면 거기도 같이 적어 주세요.
 */

type Params = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params?: Params) => void;
  }
}

export function track(name: string, params?: Params) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
    else if (import.meta.env.DEV) console.debug('[analytics]', name, params ?? {});
  } catch {
    // 통계가 실패해도 화면 동작에는 영향이 없어야 해요
  }
}
