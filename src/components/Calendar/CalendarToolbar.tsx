import type { ReactNode } from 'react';
import { Button, type ButtonSize } from '../Button/Button';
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
  /** ‹ › 버튼 크기 (기본 xsmall · 아이콘 16) */
  navSize?: ButtonSize;
  /** 오늘 버튼 크기 (기본 xsmall). 화면 시안에 맞춰 넘겨요 (홈 · 팀 프로젝트 small) */
  todaySize?: ButtonSize;
  /** 오른쪽 끝 (필터 · 보기 토글 등) */
  children?: ReactNode;
  className?: string;
};

/**
 * 캘린더 제목 줄 (Figma 나의 태스크 > 나의 일정 454:18407 기준, 모든 캘린더 공통).
 * 제목 Heading3 · ‹ › (Button neutral-ghost) · 오늘 (Button neutral-weak) · 간격 10 · 오른쪽 children.
 * 버튼 유무(onPrev · onToday)와 크기(navSize · todaySize), 오른쪽 내용은 화면마다 원래 시안대로 prop으로 넘겨요.
 */
export function CalendarToolbar({
  title,
  titleId,
  onPrev,
  onNext,
  unit = '달',
  onToday,
  navSize = 'xsmall',
  todaySize = 'xsmall',
  children,
  className,
}: CalendarToolbarProps) {
  return (
    <div className={[styles.toolbar, className].filter(Boolean).join(' ')}>
      <h2 id={titleId} className={styles.title} aria-live="polite">
        {title}
      </h2>
      {(onPrev || onNext) && (
        <div className={styles.nav}>
          <Button variant="neutral-ghost" size={navSize} icon="chevron-left" aria-label={`이전 ${unit}`} onClick={onPrev} />
          <Button variant="neutral-ghost" size={navSize} icon="chevron-right" aria-label={`다음 ${unit}`} onClick={onNext} />
        </div>
      )}
      {onToday && (
        <Button variant="neutral-weak" size={todaySize} onClick={onToday}>
          오늘
        </Button>
      )}
      {children && <div className={styles.end}>{children}</div>}
    </div>
  );
}

export default CalendarToolbar;
