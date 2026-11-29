import type { ReactNode } from 'react';
import { CalendarToolbar, type CalendarToolbarProps } from './CalendarToolbar';
import styles from './Calendar.module.css';

export type CalendarProps = Omit<CalendarToolbarProps, 'children' | 'className'> & {
  /** 제목 줄 오른쪽 끝 (필터 · 보기 토글 등) */
  actions?: ReactNode;
  /** 본문: MonthGrid · 주간 · 타임라인 등 */
  children: ReactNode;
  /** 섹션 스크린리더 이름 (titleId가 없을 때) */
  'aria-label'?: string;
  className?: string;
};

/**
 * 캘린더 패널 (Figma 나의 태스크 > 나의 일정 454:18407 기준, 모든 캘린더 공통 틀).
 * 흰 카드(background/floated · radius 32 · padding 24) 안에 제목 줄(CalendarToolbar) + 본문, 간격 16.
 * 월간 본문은 MonthGrid를 넣어요.
 */
export function Calendar({ actions, children, 'aria-label': ariaLabel, className, ...toolbar }: CalendarProps) {
  return (
    <section
      className={[styles.panel, className].filter(Boolean).join(' ')}
      aria-labelledby={toolbar.titleId}
      aria-label={toolbar.titleId ? undefined : ariaLabel}
    >
      <CalendarToolbar {...toolbar}>{actions}</CalendarToolbar>
      {children}
    </section>
  );
}

export { CalendarToolbar } from './CalendarToolbar';
export { MonthGrid, type MonthGridBar } from './MonthGrid';
export default Calendar;
