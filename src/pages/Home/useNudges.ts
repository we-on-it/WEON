import { useCallback, useEffect, useState } from 'react';
import type { ID } from '../../mocks/types';

/** 찌른 뒤 다시 찌를 수 있을 때까지 (24시간) */
export const NUDGE_COOLDOWN_MS = 24 * 3_600_000;

const STORAGE_KEY = 'weon.home.nudges';

type NudgeLog = Record<ID, number>;

// 브라우저 저장소는 막혀 있을 수 있어서(시크릿 창 등) 늘 try/catch. 못 쓰면 이 화면 안에서만 기억해요
const load = (): NudgeLog => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as NudgeLog) : {};
  } catch {
    return {};
  }
};
const save = (log: NudgeLog) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
  } catch {
    /* 저장 못 해도 화면은 동작 */
  }
};

/**
 * 태스크별로 찌른 시각을 기억해요. 찌른 지 24시간이 안 지났으면 isNudged = true.
 * 새로고침해도 유지되고(브라우저 저장소), 화면을 켜 둔 채 24시간이 지나면 자동으로 다시 찌를 수 있게 돼요.
 */
export function useNudges() {
  const [log, setLog] = useState<NudgeLog>(load);
  const [now, setNow] = useState(() => Date.now());

  // 가장 먼저 풀리는 찌르기 시각에 맞춰 다시 그려요
  useEffect(() => {
    const pending = Object.values(log)
      .map((at) => at + NUDGE_COOLDOWN_MS)
      .filter((until) => until > now);
    if (pending.length === 0) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(...pending) - now + 50);
    return () => clearTimeout(timer);
  }, [log, now]);

  const isNudged = useCallback((taskId: ID) => {
    const at = log[taskId];
    return at !== undefined && now - at < NUDGE_COOLDOWN_MS;
  }, [log, now]);

  const nudge = useCallback((taskId: ID) => {
    const at = Date.now();
    setNow(at);
    setLog((prev) => {
      const next = { ...prev, [taskId]: at };
      save(next);
      return next;
    });
  }, []);

  return { isNudged, nudge };
}
