import type { HTMLAttributes, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import styles from './MilestoneChip.module.css';

/** src/mocks/types.ts의 MilestoneType과 같은 값 */
export const MILESTONE_TYPES = ['research', 'production', 'presentation'] as const;
export type MilestoneTypeValue = (typeof MILESTONE_TYPES)[number];

export type MilestoneChipProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** 마일스톤 유형. 화면에 표시하지 않지만 리서치 유형만 결과물 제출 시 출처 필수라 받아 둬요 */
  type: MilestoneTypeValue;
  /** 마일스톤 이름 */
  name: string;
};

/**
 * Figma `MilestoneChip` 컴포넌트 (node 461:11422). 깃발 아이콘 + 마일스톤 이름. 유형(리서치·제작·발표)은 표시하지 않아요.
 * 표시용이라 클릭 동작은 없습니다.
 */
export function MilestoneChip({ type: _type, name, className, ...rest }: MilestoneChipProps) {
  return (
    <span className={[styles.chip, className].filter(Boolean).join(' ')} {...rest}>
      <Icon name="flag" size={14} className={styles.icon} />
      {name}
    </span>
  );
}

export default MilestoneChip;
