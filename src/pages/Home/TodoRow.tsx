import { DDay } from '../../components/DDay/DDay';
import { STATUS_LABEL, StatusMenu, TempStatusChip, type TaskStatusValue } from '../../components/StatusMenu/StatusMenu';
import type { Task } from '../../mocks/types';
import { daysUntil, formatMonthDay, formatTime } from './homeData';
import { TeamBadge } from './TeamBadge';
import styles from './TodoRow.module.css';

export type TodoRowProps = {
  task: Task;
  /** 기준 시각 (D-day 계산) */
  now: string;
  /** 상태 칩 메뉴에서 '시작 전'·'진행 중'을 골랐을 때 */
  onStatusChange: (status: Exclude<TaskStatusValue, 'done'>) => void;
  /** 상태 칩 메뉴에서 '완료'를 골랐을 때 (완료는 결과물 제출로 바뀌어요) */
  onRequestDone: () => void;
};

/**
 * Figma `TodoRow`. 나의 할 일 한 줄: D-day · 팀 배지 · 날짜·시각 · 제목 · 상태 칩.
 * 상태 칩(chevron)을 누르면 StatusMenu가 열려 바로 바꿀 수 있어요.
 */
export function TodoRow({ task, now, onStatusChange, onRequestDone }: TodoRowProps) {
  return (
    <div className={styles.row}>
      <div className={styles.left}>
        <DDay days={task.dueAt ? daysUntil(task.dueAt, now) : null} className={styles.dDay} />
        <span className={styles.badge}>
          <TeamBadge teamId={task.teamId} size="large" />
        </span>
        {task.dueAt && (
          <time className={styles.when} dateTime={task.dueAt}>
            <span className={styles.date}>{formatMonthDay(task.dueAt)}</span>
            <span className={styles.time}>{formatTime(task.dueAt)}</span>
          </time>
        )}
        <span className={styles.title} title={task.title}>
          {task.title}
        </span>
      </div>
      <StatusMenu
        value={task.status}
        onValueChange={onStatusChange}
        onRequestDone={onRequestDone}
        trigger={
          <button
            type="button"
            className={styles.statusButton}
            aria-label={`상태: ${STATUS_LABEL[task.status]}, 바꾸기`}
          >
            <TempStatusChip status={task.status} chevron />
          </button>
        }
      />
    </div>
  );
}

export default TodoRow;
