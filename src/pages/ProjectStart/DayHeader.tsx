import { useRef } from 'react';
import styles from './DayHeader.module.css';

export type DayHeaderProps = {
  days: Date[];
  dayWidth: number;
  /** 가로 스크롤 위치 (왼쪽 위 월 표시 · 겹침 계산) */
  scrollLeft: number;
  /** 오늘 칸 (빨간 원). 없으면 -1 */
  todayIndex?: number;
  /** 날짜 줄 스크린리더 이름 */
  'aria-label'?: string;
};

/**
 * 마일스톤 영역(로딩 · 결과) 위쪽의 월 · 날짜 줄. 칸 너비는 dayWidth로 받아요 (useDayGrid).
 * 왼쪽 위 "2026년 11월"은 가로 스크롤해도 고정되고 화면 왼쪽 끝 날짜의 월로 바뀌어요.
 * 월이 바뀌는 칸 위에는 작은 "12월" (해가 바뀌면 "2027년 1월"). 고정 표시와 겹치는 건 숨겨요.
 */
export function DayHeader({ days, dayWidth, scrollLeft, todayIndex = -1, 'aria-label': ariaLabel }: DayHeaderProps) {
  const stickyRef = useRef<HTMLSpanElement>(null);
  const stickyWidth = stickyRef.current?.offsetWidth ?? 0;
  const leftIndex = Math.min(days.length - 1, Math.max(0, Math.floor(scrollLeft / dayWidth + 0.001)));
  const leftDay = days[leftIndex];

  return (
    <>
      <div className={styles.months} aria-hidden>
        <span ref={stickyRef} className={styles.stickyMonth}>
          {leftDay.getFullYear()}년 {leftDay.getMonth() + 1}월
        </span>
        {days.map((d, i) => {
          if (i === 0 || d.getDate() !== 1) return null;
          const left = i * dayWidth;
          if (left < scrollLeft + stickyWidth + 8) return null;
          return (
            <span key={i} className={styles.month} style={{ left }}>
              {d.getMonth() === 0 ? `${d.getFullYear()}년 ` : ''}
              {d.getMonth() + 1}월
            </span>
          );
        })}
      </div>

      <ol className={styles.days} aria-label={ariaLabel} aria-hidden={ariaLabel ? undefined : true}>
        {days.map((d, i) => (
          <li key={i} className={styles.dayCell} style={{ width: dayWidth }}>
            <span
              className={[styles.day, i === todayIndex && styles.today].filter(Boolean).join(' ')}
              aria-current={i === todayIndex ? 'date' : undefined}
            >
              {d.getDate()}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

export default DayHeader;
