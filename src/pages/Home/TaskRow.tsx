import { Button } from '../../components/Button/Button';
import { DDay } from '../../components/DDay/DDay';
import { STATUS_LABEL, TempStatusChip } from '../../components/StatusMenu/StatusMenu';
import { daysUntil, formatMonthDay, formatTime, type TeamTaskItem } from './homeData';
import { TeamBadge } from './TeamBadge';
import styles from './TaskRow.module.css';

export type TaskRowProps = {
  task: TeamTaskItem;
  /** 기준 시각 (D-day 계산) */
  now: string;
  /** 찌른 지 24시간이 안 지났으면 true → "찔렀어요!" (비활성) */
  nudged: boolean;
  /** 완료된 태스크의 '확인하기' */
  onConfirm: () => void;
  /** 미완료 태스크의 '찌르기' */
  onNudge: () => void;
};

/**
 * Figma `TaskRow`. 팀 할 일 표 한 줄: D-day · 팀 배지 · 제목 · 담당자 · 날짜·시각 · 상태 칩(보기만) · 버튼.
 * 완료 = 확인하기 · 미완료 = 찌르기 → 누르면 "찔렀어요!"(비활성), 24시간 뒤 다시 찌르기.
 */
export function TaskRow({ task, now, nudged, onConfirm, onNudge }: TaskRowProps) {
  const done = task.status === 'done';
  return (
    <div className={styles.row}>
      <div className={styles.main}>
        <DDay days={task.dueAt ? daysUntil(task.dueAt, now) : null} className={[styles.text, styles.dDay].join(' ')} />
        <span className={styles.badge}>
          <TeamBadge teamId={task.teamId} size="small" />
        </span>
        <span className={[styles.text, styles.title].join(' ')} title={task.title}>
          {task.title}
        </span>
      </div>

      <div className={[styles.meta, styles.text].join(' ')}>
        <span className={styles.assignee} title={task.assignee?.name}>
          {task.assignee?.name ?? '미정'}
        </span>
        {task.dueAt && (
          <time className={styles.when} dateTime={task.dueAt}>
            <span>{formatMonthDay(task.dueAt)}</span>
            <span className={styles.time}>{formatTime(task.dueAt)}</span>
          </time>
        )}
      </div>

      <div className={styles.statusSlot}>
        <TempStatusChip status={task.status} />
        {/* 임시 칩은 스크린리더에서 숨겨져 있어 상태를 글자로 알려요 */}
        <span className={styles.srOnly}>상태: {STATUS_LABEL[task.status]}</span>
      </div>

      <div className={styles.action}>
        {done ? (
          <Button variant="brand-solid" size="xsmall" icon="check" onClick={onConfirm}>
            확인하기
          </Button>
        ) : nudged ? (
          <Button variant="neutral-weak" size="xsmall" icon="hand-point-left" disabled>
            찔렀어요!
          </Button>
        ) : (
          <Button
            variant="neutral-weak"
            size="xsmall"
            icon="hand-point-left"
            aria-label={`${task.assignee?.name ?? '담당자'}님 찌르기`}
            onClick={onNudge}
          >
            찌르기
          </Button>
        )}
      </div>
    </div>
  );
}

export default TaskRow;
