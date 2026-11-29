import { MonthGrid } from '../../components/Calendar/Calendar';
import { CalendarEvent } from './CalendarEvent';
import type { CalendarDay } from './homeData';

export type MonthCalendarProps = {
  /** 주(일~토) 단위 날짜 칸. 앞뒤 다른 달 날짜 포함 */
  weeks: CalendarDay[][];
};

/**
 * 홈 월간 캘린더 (보기 전용). 공통 MonthGrid에 그날 일정(CalendarEvent month)을 날짜 아래 칩으로 넣어요.
 */
export function MonthCalendar({ weeks }: MonthCalendarProps) {
  const days = weeks.flat();
  const byDay = new Map(days.map((d) => [d.day, d]));
  const month = days.find((d) => d.inMonth)?.day ?? days[0].day;
  const today = days.find((d) => d.isToday)?.day ?? -1;

  return (
    <MonthGrid
      month={month}
      today={today}
      renderDay={(day) => {
        const events = byDay.get(day)?.events ?? [];
        return events.length > 0 && events.map((e) => <CalendarEvent key={e.id} event={e} view="month" />);
      }}
    />
  );
}

export default MonthCalendar;
