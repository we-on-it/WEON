import type { ReactNode } from 'react';
import { DDay } from '../../components/DDay/DDay';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { STATUS_LABEL, StatusMenu, type TaskStatusValue } from '../../components/StatusMenu/StatusMenu';
import type { Task } from '../../mocks/types';
import { daysUntil, formatMonthDay, formatTime } from './homeData';
import { useIsMobile } from '../../lib/useIsMobile';
import { TeamBadge } from './TeamBadge';
import styles from './TodoRow.module.css';

/**
 * 나의 할 일 목록. 칸 위치를 여기서 한 번 정해서, 안의 TodoRow가 줄마다 같은 칸을 써요 (subgrid).
 * 자식은 TodoRowItem으로 감싸 주세요.
 */
export function TodoRowList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

/** 나의 할 일 목록의 한 칸 (li) */
export function TodoRowItem({ children }: { children: ReactNode }) {
  return <li className={styles.item}>{children}</li>;
}

export type TodoRowProps = {
  task: Task;
  /** 기준 시각 (D-day 계산) */
  now: string;
  /** 상태 칩 메뉴에서 '시작 전'·'진행 중'을 골랐을 때 */
  onStatusChange: (status: Exclude<TaskStatusValue, 'done'>) => void;
  /** 상태 칩 메뉴의 '완료' → 결과물 제출 팝업에서 제출을 마쳤을 때 */
  onSubmitted?: () => void;
};

/**
 * Figma `TodoRow`. 나의 할 일 한 줄: D-day · 팀 배지 · 날짜 · 시각 · 제목 · 상태 칩.
 * 상태 칩(chevron)을 누르면 StatusMenu가 열려 바로 바꿀 수 있어요.
 * TodoRowList 안(TodoRowItem)에 넣어야 줄마다 칸 위치가 같아요.
 */
export function TodoRow({ task, now, onStatusChange, onSubmitted }: TodoRowProps) {
  // 모바일은 메타 줄이 작은 글자라 배지도 한 단계 작게 (Body2 → Caption1)
  const isMobile = useIsMobile();
  return (
    <div className={styles.row}>
      <DDay days={task.dueAt ? daysUntil(task.dueAt, now) : null} done={task.status === 'done'} className={[styles.dDay, styles.num].join(' ')} />
      <span className={styles.team}>
        <TeamBadge teamId={task.teamId} size={isMobile ? 'medium' : 'large'} />
      </span>
      {task.dueAt &&
        (isMobile ? (
          // 모바일: 날짜·시각을 한 칸에 (D-day 칸 폭을 따라 벌어지지 않게)
          <time className={[styles.due, styles.num].join(' ')} dateTime={task.dueAt}>
            {formatMonthDay(task.dueAt)} <span className={styles.time}>{formatTime(task.dueAt)}</span>
          </time>
        ) : (
          <>
            <time className={[styles.date, styles.num].join(' ')} dateTime={task.dueAt}>
              {formatMonthDay(task.dueAt)}
            </time>
            <span className={[styles.time, styles.num].join(' ')}>{formatTime(task.dueAt)}</span>
          </>
        ))}
      <span className={styles.title} title={task.title}>
        {task.title}
      </span>
      <StatusMenu
        value={task.status}
        onValueChange={onStatusChange}
        taskId={task.id}
        onSubmitted={onSubmitted}
        trigger={
          <button
            type="button"
            className={styles.statusButton}
            aria-label={`상태: ${STATUS_LABEL[task.status]}, 바꾸기`}
          >
            <StatusChip status={task.status} chevron />
          </button>
        }
      />
    </div>
  );
}

export default TodoRow;
