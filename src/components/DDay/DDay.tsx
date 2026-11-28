import type { HTMLAttributes, Ref } from 'react';
import styles from './DDay.module.css';

export const D_DAY_TONES = ['critical', 'warning', 'default'] as const;
export type DDayTone = (typeof D_DAY_TONES)[number];

/** 0 이하(D-DAY·D+N)는 빨강, 1~2일(D-1·D-2)은 노랑, 그 밖은 기본색 */
export const dDayTone = (days: number | null): DDayTone =>
  days === null ? 'default' : days <= 0 ? 'critical' : days <= 2 ? 'warning' : 'default';

/** 3 → 'D-3', 0 → 'D-DAY', -1 → 'D+1', null → '마감 미정' */
export const formatDDay = (days: number | null): string =>
  days === null ? '마감 미정' : days < 0 ? `D+${-days}` : days === 0 ? 'D-DAY' : `D-${days}`;

export type DDayProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** 마감까지 남은 날 수. 오늘이면 0, 지났으면 음수, 마감일이 없으면 null */
  days: number | null;
};

/**
 * 마감 D-day 표시. 글자 크기·굵기는 부모를 따르고 색만 정합니다.
 * D-DAY·D+N은 빨강, D-1·D-2는 노랑, 나머지는 부모 색(className으로 지정)을 씁니다.
 */
export function DDay({ days, className, ...rest }: DDayProps) {
  return (
    <span className={[styles.dDay, className].filter(Boolean).join(' ')} data-tone={dDayTone(days)} {...rest}>
      {formatDDay(days)}
    </span>
  );
}

export default DDay;
