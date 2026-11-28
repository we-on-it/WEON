import { CalendarEvent } from './CalendarEvent';
import { WEEKDAY_LABELS, type CalendarDay } from './homeData';
import styles from './WeekCalendar.module.css';

export type WeekCalendarProps = {
  /** 일요일 ~ 토요일 7일 */
  days: CalendarDay[];
};

/**
 * 홈 주간 캘린더 (보기 전용). 일요일 ~ 토요일 요일 칸 7개에 그날 일정(CalendarEvent week)을 보여줘요.
 * 일요일 빨강 · 토요일 파랑 · 나머지 요일 tertiary · 오늘은 "오늘 N" brand + 칸 배경 background/floated-subtle.
 */
export function WeekCalendar({ days }: WeekCalendarProps) {
  return (
    <ol className={styles.days}>
      {days.map((d) => {
        const tone = d.isToday
          ? styles.todayDate
          : d.weekday === 0
            ? styles.sunday
            : d.weekday === 6
              ? styles.saturday
              : undefined;
        return (
          <li
            key={d.day}
            className={[styles.day, d.isToday && styles.today].filter(Boolean).join(' ')}
            aria-current={d.isToday ? 'date' : undefined}
          >
            <p className={[styles.date, tone].filter(Boolean).join(' ')}>
              <span aria-hidden>{d.isToday ? '오늘' : WEEKDAY_LABELS[d.weekday]}</span>
              <span aria-hidden>{d.date}</span>
              {/* 스크린리더용: "11일 수요일, 오늘" */}
              <span className={styles.srOnly}>
                {d.date}일 {WEEKDAY_LABELS[d.weekday]}요일
                {d.isToday && ', 오늘'}
                {d.events.length === 0 && ', 일정 없음'}
              </span>
            </p>
            {d.events.length > 0 && (
              <ul className={styles.events}>
                {d.events.map((e) => (
                  <li key={e.id}>
                    <CalendarEvent event={e} view="week" />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default WeekCalendar;
