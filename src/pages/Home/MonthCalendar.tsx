import { CalendarEvent } from './CalendarEvent';
import { WEEKDAY_LABELS, type CalendarDay } from './homeData';
import styles from './MonthCalendar.module.css';

export type MonthCalendarProps = {
  /** 주(일~토) 단위 날짜 칸. 앞뒤 다른 달 날짜 포함 */
  weeks: CalendarDay[][];
};

/**
 * 홈 월간 캘린더 (보기 전용). 요일 줄 + 7칸 날짜 격자에 그날 일정(CalendarEvent month)을 보여줘요.
 * 일요일 빨강 · 토요일 파랑 · 다른 달 날짜 disabled · 오늘은 "오늘 N" brand + 칸 배경 background/floated-subtle.
 */
export function MonthCalendar({ weeks }: MonthCalendarProps) {
  return (
    <div className={styles.month}>
      {/* 각 칸에 요일을 글자로 넣어 두어서, 요일 줄은 스크린리더에서 숨겨요 */}
      <ol className={styles.weekdays} aria-hidden>
        {WEEKDAY_LABELS.map((label, i) => (
          <li
            key={label}
            className={[styles.weekday, i === 0 && styles.sunday, i === 6 && styles.saturday].filter(Boolean).join(' ')}
          >
            {label}
          </li>
        ))}
      </ol>

      <ol className={styles.grid}>
        {weeks.flat().map((d) => {
          // 색: 다른 달 → disabled, 오늘 → primary SemiBold (일 · 토요일이어도), 그 밖엔 실제 요일로
          const tone = !d.inMonth
            ? styles.outside
            : d.isToday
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
                {d.isToday && <span aria-hidden>오늘</span>}
                <span aria-hidden>{d.date}</span>
                {/* 스크린리더용: "11월 11일 수요일, 오늘" */}
                <span className={styles.srOnly}>
                  {d.month}월 {d.date}일 {WEEKDAY_LABELS[d.weekday]}요일
                  {d.isToday && ', 오늘'}
                  {d.events.length === 0 && ', 일정 없음'}
                </span>
              </p>
              {d.events.length > 0 && (
                <ul className={styles.events}>
                  {d.events.map((e) => (
                    <li key={e.id}>
                      <CalendarEvent event={e} view="month" />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default MonthCalendar;
