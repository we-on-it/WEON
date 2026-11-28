import type { ButtonHTMLAttributes, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import styles from './FilterButton.module.css';

export const FILTER_BUTTON_SIZES = ['medium', 'large'] as const;
export const FILTER_BUTTON_TYPES = ['neutral-weak', 'neutral-ghost'] as const;
export type FilterButtonType = (typeof FILTER_BUTTON_TYPES)[number];
export type FilterButtonSize = (typeof FILTER_BUTTON_SIZES)[number];

/** 사이즈별 chevron 표시 크기(px) */
const CHEVRON_SIZE: Record<FilterButtonSize, number> = {
  medium: 16,
  large: 20,
};

export type FilterButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type'> & {
  ref?: Ref<HTMLButtonElement>;
  /** Figma `size`. medium은 H 36 · Body2 Medium, large는 H 42 · Heading3 SemiBold (화면 제목 옆 필터). 색·모서리·hover·open은 같아요 (기본 medium) */
  size?: FilterButtonSize;
  /**
   * Figma `type`. neutral-weak는 평소에도 회색 배경, neutral-ghost는 평소 배경 없이 hover·open 때만 연한 배경 (기본 neutral-weak).
   * applied(필터 걸림)일 때는 두 타입 모두 검정 배경이에요
   */
  type?: FilterButtonType;
  /** 필터가 걸린 상태(‘전체’가 아닌 값을 골랐을 때). 배경 fill/neutral(검정) + 글자·chevron foreground/inverted(흰색) (기본 false) */
  applied?: boolean;
  /** Figma `label` (예: 프로젝트 전체) */
  children: string;
};

/**
 * Figma `FilterButton` 컴포넌트 (node 867:18332). 목록을 거르는 드롭다운 트리거.
 * `DropdownMenu`의 trigger로 넣으면 state=open(테두리 + chevron-up)은 Radix가 주는 data-state=open으로,
 * state=hover는 CSS :hover로 처리합니다. 열리는 메뉴 크기는 size와 상관없이 같아요.
 */
export function FilterButton({ size = 'medium', type = 'neutral-weak', applied = false, children, className, ...rest }: FilterButtonProps) {
  const chevron = CHEVRON_SIZE[size];
  return (
    <button
      type="button"
      className={[styles.button, size === 'large' && styles.large, type === 'neutral-ghost' && styles.ghost, applied && styles.applied, className]
        .filter(Boolean)
        .join(' ')}
      data-applied={applied || undefined}
      {...rest}
    >
      <span className={styles.label}>{children}</span>
      <Icon name="chevron-down" size={chevron} className={styles.chevronDown} />
      <Icon name="chevron-up" size={chevron} className={styles.chevronUp} />
    </button>
  );
}

export default FilterButton;
