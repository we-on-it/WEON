import type { HTMLAttributes, Ref } from 'react';
import styles from './Tooltip.module.css';

export const TOOLTIP_TYPES = ['neutral', 'critical'] as const;
export type TooltipType = (typeof TOOLTIP_TYPES)[number];

export type TooltipProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** Figma `type`. neutral(배경 fill/neutral, 예: 기간 안내) · critical(배경 fill/critical, 예: 경고) (기본 neutral) */
  type?: TooltipType;
  /** Figma `text`. 한 줄로 짧게 */
  text: string;
};

/**
 * Figma `Tooltip` 컴포넌트. 짧은 안내 말풍선이며 MilestoneBar 밖에서도 재사용합니다.
 * 모양만 그려요. 언제 보일지·어디에 띄울지는 쓰는 쪽에서 정합니다 (예: MilestoneBar는 막대 위에 띄움).
 * 대상 요소의 aria-describedby에 이 툴팁의 id를 연결해 주세요.
 */
export function Tooltip({ type = 'neutral', text, className, ...rest }: TooltipProps) {
  return (
    <span role="tooltip" className={[styles.tooltip, styles[type], className].filter(Boolean).join(' ')} {...rest}>
      {text}
    </span>
  );
}

export default Tooltip;
