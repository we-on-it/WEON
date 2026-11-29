import type { ReactNode } from 'react';
import { Button } from '../Button/Button';
import styles from './CalendarToolbar.module.css';

export type CalendarToolbarProps = {
  /** "2026년 11월" · "2026년 11월 2주차" (Heading3) */
  title: ReactNode;
  /** 제목 id (섹션 aria-labelledby용) */
  titleId?: string;
  /** ‹ › 이동. 없으면 화살표를 숨겨요 (예: 타임라인) */
  onPrev?: () => void;
  onNext?: () => void;
  /** 화살표 스크린리더 이름 단위: "이전 달" · "이전 주" (기본 달) */
  unit?: '달' | '주';
  /** 오늘 버튼. 없으면 숨겨요 */
  onToday?: () => void;
  /** 오른쪽 끝 (필터 · 보기 토글 등) */
  children?: ReactNode;
  className?: string;
};

/**
 * 캘린더 제목 줄 (Figma 나의 태스크 > 나의 일정 454:18407 기준, 모든 캘린더 공통).
 * 제목 Heading3 · ‹ › (Button neutral-ghost xsmall) · 오늘 (Button neutral-weak xsmall) · 간격 10 · 오른쪽 children
 */
export function CalendarToolbar({ title, titleId, onPrev, onNext, unit = '달', onToday, children, className }: CalendarToolbarProps) {
  return (
    <div className={[styles.toolbar, className].filter(Boolean).join(' ')}>
      <h2 id={titleId} className={styles.title} aria-live="polite">
        {title}
      </h2>
      {(onPrev || onNext) && (
        <div className={styles.nav}>
          <Button variant="neutral-ghost" size="xsmall" icon="chevron-left" aria-label={`이전 ${unit}`} onClick={onPrev} />
          <Button variant="neutral-ghost" size="xsmall" icon="chevron-right" aria-label={`다음 ${unit}`} onClick={onNext} />
        </div>
      )}
      {onToday && (
        <Button variant="neutral-weak" size="xsmall" onClick={onToday}>
          오늘
        </Button>
      )}
      {children && <div className={styles.end}>{children}</div>}
    </div>
  );
}

export default CalendarToolbar;
