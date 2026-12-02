import type { HTMLAttributes, Ref } from 'react';
import styles from './DDay.module.css';

export const D_DAY_TONES = ['critical', 'warning', 'default'] as const;
export type DDayTone = (typeof D_DAY_TONES)[number];

/**
 * D-day 색 규칙 (앱 전체 공통 — 화면에서 따로 정하지 말고 이 컴포넌트를 쓰세요)
 * - D-DAY · D+N (마감 당일·지남): 빨강 foreground/critical
 * - D-1 · D-2: 주황 foreground/warning
 * - 그 밖 · 마감 미정 · 완료된 태스크: 부모 글자색
 * 완료된 태스크는 D-day를 세지 않고 아무것도 보이지 않아요. 마감일·실제 완료일은 화면의 날짜 칸에서 함께 보여 줘요.
 */
export const dDayTone = (days: number | null, done = false): DDayTone =>
  done || days === null ? 'default' : days <= 0 ? 'critical' : days <= 2 ? 'warning' : 'default';

/** 3 → 'D-3', 0 → 'D-DAY', -1 → 'D+1', null → '마감 미정', 완료 → '' (표시 안 함) */
export const formatDDay = (days: number | null, done = false): string =>
  done ? '' : days === null ? '마감 미정' : days < 0 ? `D+${-days}` : days === 0 ? 'D-DAY' : `D-${days}`;

export type DDayProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** 마감까지 남은 날 수. 오늘이면 0, 지났으면 음수, 마감일이 없으면 null */
  days: number | null;
  /** 완료된 태스크면 true. D-day를 세지 않고 아무것도 보이지 않아요 (기본 false) */
  done?: boolean;
};

/**
 * 마감 D-day 표시. 글자 크기·굵기는 부모를 따르고 색만 정합니다.
 * D-DAY·D+N은 빨강, D-1·D-2는 노랑, 나머지는 부모 색(className으로 지정)을 씁니다. 완료면 비워 둬요.
 */
export function DDay({ days, done = false, className, ...rest }: DDayProps) {
  return (
    <span className={[styles.dDay, className].filter(Boolean).join(' ')} data-tone={dDayTone(days, done)} {...rest}>
      {formatDDay(days, done)}
    </span>
  );
}

export default DDay;
