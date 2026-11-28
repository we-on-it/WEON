import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react';
import styles from './Skeleton.module.css';

export type SkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  ref?: Ref<HTMLSpanElement>;
  /** 너비. 숫자는 px, 문자열은 그대로 (기본 '100%') */
  width?: number | string;
  /** 높이. 숫자는 px (기본 16) */
  height?: number | string;
  /** 모서리. 숫자는 px, 'pill'은 완전히 둥글게 (기본 8) */
  radius?: number | 'pill';
  /** 원. width만 주면 같은 높이의 원이 돼요 */
  circle?: boolean;
};

const px = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

/**
 * 데이터를 불러오는 동안 글자·이미지 자리를 채우는 회색 막대.
 * 장식이라 스크린리더에서 숨겨요. 화면 단위로는 SkeletonGroup으로 감싸 "불러오는 중"을 알려 주세요.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  radius = 8,
  circle = false,
  className,
  style,
  ...rest
}: SkeletonProps) {
  const h = circle ? width : height;
  return (
    <span
      aria-hidden
      className={[styles.skeleton, className].filter(Boolean).join(' ')}
      style={
        {
          '--skeleton-width': px(width),
          '--skeleton-height': px(h),
          '--skeleton-radius': circle || radius === 'pill' ? 'var(--round-pill)' : px(radius),
          ...style,
        } as CSSProperties
      }
      {...rest}
    />
  );
}

export type SkeletonGroupProps = HTMLAttributes<HTMLDivElement> & {
  /** 스크린리더가 읽을 문구 (기본 '불러오는 중') */
  label?: string;
  children: ReactNode;
};

/**
 * 스켈레톤 화면 전체를 감싸는 틀. 스크린리더에 "불러오는 중"을 알리고,
 * 금방(0.15초 안) 끝나는 로딩에서는 깜빡이지 않도록 살짝 늦게 나타나요.
 */
export function SkeletonGroup({ label = '불러오는 중', className, children, ...rest }: SkeletonGroupProps) {
  return (
    <div
      role="status"
      aria-busy
      className={[styles.group, className].filter(Boolean).join(' ')}
      {...rest}
    >
      <span className={styles.visuallyHidden}>{label}</span>
      {children}
    </div>
  );
}

export default Skeleton;
