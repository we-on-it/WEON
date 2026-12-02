import type { HTMLAttributes, ReactNode } from 'react';
import styles from './AppLayout.module.css';

export type AppLayoutProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** 왼쪽 사이드바 (Sidebar 컴포넌트) */
  sidebar: ReactNode;
  /** 본문. 사이드바 옆에 붙고 최대 1440px까지 늘어나요 */
  children: ReactNode;
};

/**
 * 앱 화면 공통 틀. 모든 화면이 같은 자리에서 시작하도록 여기서만 여백을 정해요.
 *
 * | 20 | 사이드바 248 | 20 |←20→[ 본문: 남는 폭을 채우고 최대 1440 ]←남는 공간(최소 40)→|
 *
 * - 사이드바는 화면 높이에 맞춰 고정(sticky), 바깥 여백 20
 * - 본문은 사이드바 카드에서 40 떨어져 붙고, 위 53 · 아래 40
 * - 화면이 넓어지면 본문이 1440까지 늘어나고, 그보다 남는 공간은 오른쪽에만 생겨요
 * - 최소 지원 폭 1280 (README 화면 폭).
 *   1024 미만(좁은 화면)에서는 Sidebar가 아래 앱 바(메뉴 5개)와 팀 프로젝트 상단 탭으로 바뀌어요 (Sidebar.module.css)
 */
export function AppLayout({ sidebar, children, className, ...rest }: AppLayoutProps) {
  return (
    <div className={[styles.layout, className].filter(Boolean).join(' ')} {...rest}>
      <div className={styles.rail}>{sidebar}</div>
      <div className={styles.content}>
        <div className={styles.inner}>{children}</div>
      </div>
    </div>
  );
}

export default AppLayout;
