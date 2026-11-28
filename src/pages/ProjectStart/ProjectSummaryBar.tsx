import type { ReactNode } from 'react';
import styles from './ProjectSummaryBar.module.css';

export type ProjectSummaryItem = {
  /** 라벨 (예: "프로젝트 기간") */
  label: string;
  /** 값 (예: "11/18(수) ~ 12/03(목)") */
  value: ReactNode;
};

export type ProjectSummaryBarProps = {
  /** 가로로 나열할 항목. 지금은 "프로젝트 기간" 하나지만 늘어날 수 있어요 */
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
const pad2 = (n: number) => String(n).padStart(2, '0');

/** "11/18(수)" */
export function formatShortDate(date: Date): string {
  return `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}(${WEEKDAYS[date.getDay()]})`;
}

/** "11/18(수) ~ 12/03(목)" */
export function formatPeriod(start: Date, end: Date): string {
  return `${formatShortDate(start)} ~ ${formatShortDate(end)}`;
}

export default ProjectSummaryBar;
