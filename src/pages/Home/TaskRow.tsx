import type { ReactNode } from 'react';
import { Avatar } from '../../components/Avatar/Avatar';
import { Button } from '../../components/Button/Button';
import { DDay } from '../../components/DDay/DDay';
import { StatusChip } from '../../components/StatusChip/StatusChip';
import { daysUntil, formatMonthDay, formatTime, type TeamTaskItem } from './homeData';
import { useIsMobile } from '../../lib/useIsMobile';
import { TeamBadge } from './TeamBadge';
import styles from './TaskRow.module.css';

/**
 * 할 일 표 목록. 칸 위치를 여기서 한 번 정해서, 안의 TaskRow가 줄마다 같은 칸을 써요 (subgrid).
 * 자식은 TaskRowItem으로 감싸 주세요.
 */
export function TaskRowList({ children }: { children: ReactNode }) {
  return <ul className={styles.list}>{children}</ul>;
}

/** 할 일 표 목록의 한 칸 (li) */
export function TaskRowItem({ children }: { children: ReactNode }) {
  return <li className={styles.item}>{children}</li>;
}

export type TaskRowProps = {
  task: TeamTaskItem;
  /** 기준 시각 (D-day 계산) */
  now: string;
  /** 찌른 지 1시간이 안 지났으면 true → "찔렀어요!" (비활성) */
  nudged: boolean;
  /** 완료된 태스크의 '확인하기' */
  onConfirm: () => void;
  /** 미완료 태스크의 '찌르기' */
  onNudge: () => void;
};

/**
 * Figma `TaskRow`. 팀 할 일 표 한 줄: D-day · 팀 배지 · 제목 · 담당자 · 날짜 · 시각 · 상태 칩(보기만) · 버튼.
 * 완료 = 확인하기 · 미완료 = 찌르기 → 누르면 "찔렀어요!"(비활성), 1시간 뒤 다시 찌르기.
 * TaskRowList 안(TaskRowItem)에 넣어야 줄마다 칸 위치가 같아요.
 */
export function TaskRow({ task, now, nudged, onConfirm, onNudge }: TaskRowProps) {
  // 모바일은 메타 줄이 작은 글자라 배지도 한 단계 작게 (Body2 → Caption1)
  const isMobile = useIsMobile();
  const done = task.status === 'done';
  return (
    <div className={styles.row}>
      <DDay
        days={task.dueAt ? daysUntil(task.dueAt, now) : null}
        done={done}
        className={[styles.text, styles.num, styles.dDay].join(' ')}
      />
      <span className={styles.team}>
        <TeamBadge teamId={task.teamId} size={isMobile ? 'medium' : 'large'} />
      </span>
      <span className={[styles.text, styles.title].join(' ')} title={task.title}>
        {task.title}
      </span>
      <span className={styles.assignee} title={task.assignee?.name}>
        {task.assignee && (
          <Avatar size="small" initial={task.assignee.name.charAt(0)} src={task.assignee.avatarUrl ?? undefined} />
        )}
        <span className={styles.text}>{task.assignee?.name ?? '미정'}</span>
      </span>
      {task.dueAt &&
        (isMobile ? (
          // 모바일: 날짜·시각을 한 칸에 (D-day 칸 폭을 따라 벌어지지 않게)
          <time className={[styles.text, styles.num, styles.due].join(' ')} dateTime={task.dueAt}>
            {formatMonthDay(task.dueAt)} <span className={styles.time}>{formatTime(task.dueAt)}</span>
          </time>
        ) : (
          <>
            <time className={[styles.text, styles.num, styles.date].join(' ')} dateTime={task.dueAt}>
              {formatMonthDay(task.dueAt)}
            </time>
            <span className={[styles.text, styles.num, styles.time].join(' ')}>{formatTime(task.dueAt)}</span>
          </>
        ))}

      <span className={styles.status}>
        <StatusChip status={task.status} />
      </span>

      <span className={styles.action}>
        {done ? (
          <Button variant="brand-solid" size="xsmall" icon="check" onClick={onConfirm}>
            확인하기
          </Button>
        ) : !task.assignee ? null : nudged ? (
          <Button variant="neutral-weak" size="xsmall" icon="hand-point-left" disabled>
            찔렀어요!
          </Button>
        ) : (
          <Button
            variant="neutral-weak"
            size="xsmall"
            icon="hand-point-left"
            aria-label={`${task.assignee.name}님 찌르기`}
            onClick={onNudge}
          >
            찌르기
          </Button>
        )}
      </span>
    </div>
  );
}

export default TaskRow;
