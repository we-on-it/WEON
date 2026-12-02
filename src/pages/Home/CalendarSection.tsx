import { useMemo, useState } from 'react';
import { Calendar } from '../../components/Calendar/Calendar';
import { useIsMobile } from '../../lib/useIsMobile';
import { SegmentedControl, type SegmentedControlOption } from '../../components/SegmentedControl/SegmentedControl';
import { getCalendarMonth, getCalendarWeek, type CalendarView } from './homeData';
import { MonthCalendar } from './MonthCalendar';
import { WeekCalendar } from './WeekCalendar';
import styles from './CalendarSection.module.css';

const VIEW_OPTIONS = [
  { value: 'week', label: '주간' },
  { value: 'month', label: '월간' },
] as const satisfies readonly SegmentedControlOption<CalendarView>[];

export type CalendarSectionProps = {
  /** 기준 시각 (오늘 표시) */
  now: string;
  /** 처음 보기 (기본 week) */
  initialView?: CalendarView;
};

/**
 * 홈 캘린더 섹션 (보기 전용, 일정 클릭 동작 없음).
 * 공통 Calendar 패널: 제목 "2026년 11월 2주차"(주간) · "2026년 11월"(월간) + ‹ › + 오늘 + 오른쪽 주간/월간 토글.
 * 좁은 화면(1024 미만)에서는 토글 없이 주간만 보여요 (월간 칸이 너무 좁아서)
 */
export function CalendarSection({ now, initialView = 'week' }: CalendarSectionProps) {
  const [selectedView, setView] = useState<CalendarView>(initialView);
  const isMobile = useIsMobile();
  const view: CalendarView = isMobile ? 'week' : selectedView;
  // 주간·월간은 각자 위치를 기억해요 (토글을 오가도 보던 주·달 유지)
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);

  const week = useMemo(() => getCalendarWeek(weekOffset, now), [weekOffset, now]);
  const month = useMemo(() => getCalendarMonth(monthOffset, now), [monthOffset, now]);
  const isWeek = view === 'week';
  const unit = isWeek ? '주' : '달';
  const move = (delta: number) => (isWeek ? setWeekOffset((w) => w + delta) : setMonthOffset((m) => m + delta));
  // 주간이면 오늘이 가운데 오는 7일로, 월간이면 이번 달로
  const goToday = () => (isWeek ? setWeekOffset(0) : setMonthOffset(0));

  return (
    <Calendar
      className={styles.section}
      titleId="home-calendar-title"
      title={isWeek ? week.title : month.title}
      unit={unit}
      onPrev={() => move(-1)}
      onNext={() => move(1)}
      onToday={goToday}
      todaySize="small"
      actions={isMobile ? undefined : <SegmentedControl aria-label="캘린더 보기" options={VIEW_OPTIONS} value={view} onValueChange={setView} />}
    >
      {isWeek ? <WeekCalendar days={week.days} /> : <MonthCalendar weeks={month.weeks} />}
    </Calendar>
  );
}

export default CalendarSection;
