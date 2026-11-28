import type { CSSProperties, HTMLAttributes, Ref } from 'react';
import styles from './NotificationDot.module.css';

export type NotificationDotProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** 지름(px). 테두리 1px 포함 (기본 8). Avatar 안에서는 small 6 · medium 8 · large 10 */
  size?: number;
  /** 스크린리더용 설명 (예: "새 알림"). 생략하면 장식으로 숨겨지니, 옆 글자에 개수 등을 함께 적어 주세요 */
  'aria-label'?: string;
};

/**
 * Figma `NotificationDot` 컴포넌트. 새 알림 표시 점.
 * Avatar 오른쪽 위(dot)뿐 아니라 사이드바 메뉴·탭 등에서도 재사용합니다.
 */
export function NotificationDot({ size = 8, className, style, 'aria-label': ariaLabel, ...rest }: NotificationDotProps) {
  return (
    <span
      className={[styles.dot, className].filter(Boolean).join(' ')}
      style={{ '--dot-size': `${size}px`, ...style } as CSSProperties}
      {...(ariaLabel ? { role: 'img', 'aria-label': ariaLabel } : { 'aria-hidden': true })}
      {...rest}
    />
  );
}

export default NotificationDot;
