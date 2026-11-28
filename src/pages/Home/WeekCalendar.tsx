import { Icon } from '../../components/Icon/Icon';
import { CalendarEvent } from './CalendarEvent';
import { WEEKDAY_LABELS, type CalendarWeek } from './homeData';
import styles from './WeekCalendar.module.css';

export type WeekCalendarProps = {
  week: CalendarWeek;
  onPrevWeek: () => void;
  onNextWeek: () => void;
};

/**
 * 홈 주간 캘린더. 일요일 ~ 토요일 요일 칸 7개에 그날 일정(CalendarEvent)을 보여줘요.
 * 일요일 빨강 · 토요일 파랑 · 오늘은 "오늘" + SemiBold · 나머지 요일은 tertiary.
 */
export function WeekCalendar({ week, onPrevWeek, onNextWeek }: WeekCalendarProps) {
  return (
    <section className={styles.calendar} aria-labelledby="home-week-title">
      <div className={styles.header}>
        <h2 id="home-week-title" className={styles.title} aria-live="polite">
          {week.title}
        </h2>
        <button type="button" className={styles.nav} aria-label="이전 주" onClick={onPrevWeek}>
          <Icon name="chevron-left" size={16} />
        </button>
        <button type="button" className={styles.nav} aria-label="다음 주" onClick={onNextWeek}>
          <Icon name="chevron-right" size={16} />
        </button>
      </div>

      <div className={styles.card}>
        <ol className={styles.days}>
          {week.days.map((d) => {
            const tone = d.isToday
              ? styles.today
              : d.weekday === 0
                ? styles.sunday
                : d.weekday === 6
                  ? styles.saturday
                  : undefined;
            const weekdayName = `${WEEKDAY_LABELS[d.weekday]}요일`;
            return (
              <li key={d.day} className={styles.day} aria-current={d.isToday ? 'date' : undefined}>
                <p className={[styles.date, tone].filter(Boolean).join(' ')}>
                  <span aria-hidden>{d.isToday ? '오늘' : WEEKDAY_LABELS[d.weekday]}</span>
                  <span aria-hidden>{d.date}</span>
                  {/* 스크린리더용: "11일 수요일, 오늘" */}
                  <span className={styles.srOnly}>
                    {d.date}일 {weekdayName}
                    {d.isToday && ', 오늘'}
                    {d.events.length === 0 && ', 일정 없음'}
                  </span>
                </p>
                {d.events.length > 0 && (
                  <ul className={styles.events}>
                    {d.events.map((e) => (
                      <li key={e.id}>
                        <CalendarEvent event={e} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default WeekCalendar;
