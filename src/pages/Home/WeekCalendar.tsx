import { CalendarEvent } from './CalendarEvent';
import { WEEKDAY_LABELS, type CalendarDay } from './homeData';
import styles from './WeekCalendar.module.css';

export type WeekCalendarProps = {
  /** 가운데 날짜 -3일 ~ +3일, 7일 (첫 칸이 일요일이 아닐 수 있어요) */
  days: CalendarDay[];
};

/**
 * 홈 주간 캘린더 (보기 전용). 날짜 칸 7개에 그날 일정(CalendarEvent week)을 보여줘요.
 * 첫 칸이 일요일이 아닐 수 있어서, 요일 글자·색은 칸 위치가 아니라 실제 날짜의 요일로 정해요
 * (일요일 빨강 · 토요일 파랑 · 나머지 tertiary). 오늘 표시("오늘 N")는 오늘 날짜가 보일 때만.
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
            className={styles.day}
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
