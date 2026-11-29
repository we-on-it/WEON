import { getTeam } from '../../mocks/queries';
import type { ScheduleEvent } from '../../mocks/types';
import { calendarEventTitle, formatTime, type CalendarView } from './homeData';
import { TeamBadge } from './TeamBadge';
import styles from './CalendarEvent.module.css';

export type CalendarEventProps = {
  event: ScheduleEvent;
  /**
   * Figma `view`. week = 요일 칸(팀 배지 · 팀 이름까지), month = 날짜 칸 한 줄 칩 (기본 week)
   */
  view?: CalendarView;
};

/**
 * Figma `CalendarEvent`. 캘린더 칸 안의 일정 하나 (보기 전용, 클릭 동작 없음).
 * week: timed = 팀 배지 + 제목 + 시작 시각 · all-day = 팀 색 배경 + 팀 이름 + 제목
 * month: timed · all-day 구분 없이 팀 색 칩 한 줄 "팀이름 / 할 일" (시각 없음, 넘치면 말줄임).
 *   나의 태스크 > 일정 탭(ScheduleTab)의 마일스톤 막대(.bar)와 같은 모양이에요
 */
export function CalendarEvent({ event, view = 'week' }: CalendarEventProps) {
  const team = getTeam(event.teamId);
  const title = calendarEventTitle(event);
  const teamName = team?.name;
  const accent = team && styles[team.accent];

  if (view === 'month') {
    // 팀 이름이 글자로 보이니 스크린리더용 팀 이름은 따로 넣지 않아요
    const label = teamName ? `${teamName} / ${title}` : title;
    return (
      <div className={[styles.monthChip, accent].filter(Boolean).join(' ')} title={label}>
        <span className={styles.chipLabel}>{label}</span>
      </div>
    );
  }

  if (event.allDay) {
    return (
      <div className={[styles.event, styles.allDay, accent].filter(Boolean).join(' ')}>
        <span className={styles.teamLabel}>{teamName}</span>
        <span className={styles.title}>{title}</span>
      </div>
    );
  }

  return (
    <div className={[styles.event, styles.timed].join(' ')}>
      <TeamBadge teamId={event.teamId} size="large" />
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
