import type { HTMLAttributes, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import styles from './StatusChip.module.css';

/** src/mocks/types.ts의 TaskStatus와 같은 값 */
export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;
export type TaskStatusValue = (typeof TASK_STATUSES)[number];

export const STATUS_LABEL: Record<TaskStatusValue, string> = {
  todo: '시작 전',
  in_progress: '진행 중',
  done: '완료',
};

export type StatusChipProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** Figma `state`. 시작 전 · 진행 중 · 완료 */
  status: TaskStatusValue;
  /** Figma `chevron`. 누르면 StatusMenu가 열리는 칩이면 true (기본 false) */
  chevron?: boolean;
};

/**
 * Figma `StatusChip` 컴포넌트 (node 588:28185). 태스크 상태 표시.
 * dot 8 + Body2 SemiBold · pill · 최소 높이 32. 색은 상태별 semantic 토큰.
 * 표시용이라 클릭 동작은 없어요. 상태를 바꾸려면 StatusMenu의 trigger로 감싸 주세요.
 */
export function StatusChip({ status, chevron = false, className, ...rest }: StatusChipProps) {
  return (
    <span className={[styles.chip, styles[status], className].filter(Boolean).join(' ')} {...rest}>
      <span className={styles.dot} aria-hidden />
      {STATUS_LABEL[status]}
      {chevron && <Icon name="chevron-down" size={16} />}
    </span>
  );
}

export default StatusChip;
