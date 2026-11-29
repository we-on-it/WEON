import { useLayoutEffect, useRef, useState, type UIEvent } from 'react';

/** 하루 칸 최소 너비. 영역 너비 / 일수가 이보다 작으면 이 너비로 고정하고 가로 스크롤 */
export const MIN_DAY_WIDTH = 44;

const DAY_MS = 24 * 60 * 60 * 1000;
/** 그날 0시 기준 날짜 수 (서머타임 영향 없이) */
export const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * 마일스톤 영역(로딩 · 결과)의 날짜 칸 계산.
 * 하루 칸 = 영역 너비 / 전체 일수 (최소 44). 44보다 좁아지면 44로 고정하고 영역 안에서만 가로 스크롤해요.
 * 처음 열 때는 오늘이 영역 가운데 오게 스크롤해 두고(결과 화면 [오늘]도 같은 자리), 오늘이 기간 밖이면 시작일부터 보여줘요.
 */
export function useDayGrid({ startDate, endDate, today }: { startDate: Date; endDate: Date; today: Date }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, scrollLeft: 0 });

  /* ── 영역 너비 재기 ── */
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setViewport({ width: el.clientWidth, scrollLeft: el.scrollLeft });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const first = dayNumber(startDate);
  const dayCount = Math.max(1, dayNumber(endDate) - first + 1);
  const dayWidth = viewport.width ? Math.max(MIN_DAY_WIDTH, viewport.width / dayCount) : MIN_DAY_WIDTH;
  const trackWidth = dayWidth * dayCount;
  const days = Array.from({ length: dayCount }, (_, i) => addDays(startDate, i));
  const todayIndex = dayNumber(today) - first;
  const todayInRange = todayIndex >= 0 && todayIndex < dayCount;

  /** 오늘 칸 가운데가 영역 가운데 오는 스크롤 위치 (양 끝을 넘지 않게). 기간 밖이면 시작일(0) */
  const todayScrollLeft = todayInRange
    ? Math.min(
        Math.max(0, trackWidth - viewport.width),
        Math.max(0, (todayIndex + 0.5) * dayWidth - viewport.width / 2),
      )
    : 0;

  /* ── 처음 한 번: 오늘이 가운데 오게, 기간 밖이면 시작일부터 ── */
  const initialScrollDone = useRef(false);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !viewport.width || initialScrollDone.current) return;
    initialScrollDone.current = true;
    el.scrollLeft = todayScrollLeft;
    setViewport((v) => ({ ...v, scrollLeft: el.scrollLeft }));
  }, [viewport.width, todayScrollLeft]);

  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    // 이벤트 대상은 핸들러가 끝나면 비워지므로 값을 먼저 읽어 둬요
    const scrollLeft = e.currentTarget.scrollLeft;
    setViewport((v) => ({ ...v, scrollLeft }));
  };

  return {
    scrollRef,
    viewport,
    onScroll,
    first,
    dayCount,
    dayWidth,
    trackWidth,
    days,
    todayIndex,
    todayInRange,
    todayScrollLeft,
  };
}
