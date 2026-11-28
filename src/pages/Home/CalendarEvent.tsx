import { getTeam } from '../../mocks/queries';
import type { ScheduleEvent } from '../../mocks/types';
import { calendarEventTitle, formatTime } from './homeData';
import { TeamBadge } from './TeamBadge';
import styles from './CalendarEvent.module.css';

export type CalendarEventProps = {
  event: ScheduleEvent;
};

/**
 * Figma `CalendarEvent`. 주간 캘린더 요일 칸 안의 일정 하나.
 * timed(시간 있는 일정) = 팀 배지 + 제목 + 시작 시각 · all-day(하루 종일) = 팀 색 배경 + 팀 이름 + 제목.
 */
export function CalendarEvent({ event }: CalendarEventProps) {
  const team = event.teamId ? getTeam(event.teamId) : undefined;
  const title = calendarEventTitle(event);

  if (event.allDay) {
    return (
      <div className={[styles.event, styles.allDay, team && styles[team.accent]].filter(Boolean).join(' ')}>
        <span className={styles.teamLabel}>{team?.name ?? '개인'}</span>
        <span className={styles.title}>{title}</span>
      </div>
    );
  }

  return (
    <div className={[styles.event, styles.timed].join(' ')}>
      <TeamBadge teamId={event.teamId} size="small" />
      <span className={styles.info}>
        <span className={styles.title}>{title}</span>
        <time className={styles.time} dateTime={event.startAt}>
          {formatTime(event.startAt)}
        </time>
      </span>
    </div>
  );
}

export default CalendarEvent;
