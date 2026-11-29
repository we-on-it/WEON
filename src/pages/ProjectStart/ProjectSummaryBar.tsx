import type { ReactNode } from 'react';
import styles from './ProjectSummaryBar.module.css';

export type ProjectSummaryItem = {
  /** 라벨 (예: "프로젝트 시작일") */
  label: string;
  /** 값 (예: "11/11(수)") */
  value: ReactNode;
};

export type ProjectSummaryBarProps = {
  /** 가로로 나열할 항목 (gap 40). 다음 단계(마일스톤 로딩 · 결과)에서도 항목을 바꿔 재사용해요 */
  items: ProjectSummaryItem[];
  className?: string;
};

/** "시작하기" 팝업의 프로젝트 요약 바. 보여주기만 해요 (입력칸 아님) */
export function ProjectSummaryBar({ items, className }: ProjectSummaryBarProps) {
  return (
    <dl className={[styles.bar, className].filter(Boolean).join(' ')}>
      {items.map((item) => (
        <div key={item.label} className={styles.item}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** 요약 바 날짜: "11/11(수)" · "12/3(목)" (앞자리 0 없이, 띄어쓰기 없이) */
export function formatSummaryDate(date: Date): string {
  return `${date.getMonth() + 1}/${date.getDate()}(${WEEKDAYS[date.getDay()]})`;
}

export default ProjectSummaryBar;
