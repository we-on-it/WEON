import { getTeam } from '../../mocks/queries';
import type { ScheduleEvent } from '../../mocks/types';
import { calendarEventTitle, formatTime, type CalendarView } from './homeData';
import { TeamBadge } from './TeamBadge';
import styles from './CalendarEvent.module.css';

export type CalendarEventProps = {
  event: ScheduleEvent;
  /**
   * Figma `view`. week = 요일 칸(팀 배지 · 팀 이름까지), month = 날짜 칸 한 줄 (기본 week)
   */
  view?: CalendarView;
};

/**
 * Figma `CalendarEvent`. 캘린더 칸 안의 일정 하나 (보기 전용, 클릭 동작 없음).
 * week: timed = 팀 배지 + 제목 + 시작 시각 · all-day = 팀 색 배경 + 팀 이름 + 제목
 * month: 한 줄 — timed = 팀 색 점 + 제목 + 시작 시각 · all-day = 팀 색 배경 + 제목
 */
export function CalendarEvent({ event, view = 'week' }: CalendarEventProps) {
  const team = event.teamId ? getTeam(event.teamId) : undefined;
  const title = calendarEventTitle(event);
  const teamName = team?.name ?? '개인';
  const accent = team && styles[team.accent];
  const viewClass = view === 'month' ? styles.month : undefined;

  if (event.allDay) {
    return (
      <div className={[styles.event, styles.allDay, viewClass, accent].filter(Boolean).join(' ')}>
        {view === 'week' ? (
          <span className={styles.teamLabel}>{teamName}</span>
        ) : (
          // 월간은 팀 이름을 색으로만 보여줘서, 스크린리더에는 글자로 알려요
          <span className={styles.srOnly}>{teamName} </span>
        )}
        <span className={styles.title}>{title}</span>
      </div>
    );
  }

  if (view === 'month') {
    return (
      <div className={[styles.event, styles.monthTimed, accent].filter(Boolean).join(' ')}>
        <span className={styles.dot} aria-hidden />
        <span className={styles.srOnly}>{teamName} </span>
        <span className={styles.info}>
          <span className={styles.title}>{title}</span>
          <time className={styles.time} dateTime={event.startAt}>
            {formatTime(event.startAt)}
          </time>
        </span>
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
