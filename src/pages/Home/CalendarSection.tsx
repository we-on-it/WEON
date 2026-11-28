import { useMemo, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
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
 * 제목 줄: "2026년 11월 2주차"(주간) · "2026년 11월"(월간) + ‹ › 이동 + 오늘 버튼 + 오른쪽 주간/월간 토글.
 */
export function CalendarSection({ now, initialView = 'week' }: CalendarSectionProps) {
  const [view, setView] = useState<CalendarView>(initialView);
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
    <section className={styles.section} aria-labelledby="home-calendar-title">
      <div className={styles.header}>
        <div className={styles.left}>
          <h2 id="home-calendar-title" className={styles.title} aria-live="polite">
            {isWeek ? week.title : month.title}
          </h2>
          <div className={styles.navGroup}>
            <button type="button" className={styles.nav} aria-label={`이전 ${unit}`} onClick={() => move(-1)}>
              <Icon name="chevron-left" size={16} />
            </button>
            <button type="button" className={styles.nav} aria-label={`다음 ${unit}`} onClick={() => move(1)}>
              <Icon name="chevron-right" size={16} />
            </button>
          </div>
          <Button size="small" variant="neutral-weak" onClick={goToday}>
            오늘
          </Button>
        </div>

        <SegmentedControl
          className={styles.toggle}
          aria-label="캘린더 보기"
          options={VIEW_OPTIONS}
          value={view}
          onValueChange={setView}
        />
      </div>

      <div className={styles.card}>
        {isWeek ? <WeekCalendar days={week.days} /> : <MonthCalendar weeks={month.weeks} />}
      </div>
    </section>
  );
}

export default CalendarSection;
