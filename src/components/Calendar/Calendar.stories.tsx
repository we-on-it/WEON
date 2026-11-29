import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { accentStyle } from '../../lib/accentColor';
import { Calendar } from './Calendar';
import { formatYearMonth, isoToDay, monthStart } from './calendarDay';
import { MonthGrid, type MonthGridBar } from './MonthGrid';

const TODAY = isoToDay('2026-11-11');

const BARS: MonthGridBar[] = [
  { id: 'a', start: isoToDay('2026-11-02'), end: isoToDay('2026-11-10'), label: '리서치 / 사용자 인터뷰', flag: true, style: accentStyle('teal') },
  { id: 'b', start: isoToDay('2026-11-09'), end: isoToDay('2026-11-20'), label: '제작 / 전시 포스터', flag: true, style: accentStyle('orange') },
  { id: 'c', start: isoToDay('2026-11-12'), end: isoToDay('2026-11-12'), label: '중간 발표', style: accentStyle('pink') },
  { id: 'd', start: isoToDay('2026-11-23'), end: isoToDay('2026-12-04'), label: '테스트 / 사용성 평가', flag: true, style: accentStyle('purple') },
];

function MonthDemo({ bars }: { bars?: MonthGridBar[] }) {
  const [month, setMonth] = useState(monthStart(TODAY));
  return (
    <Calendar
      aria-label="캘린더"
      title={formatYearMonth(month)}
      onPrev={() => setMonth((m) => monthStart(m, -1))}
      onNext={() => setMonth((m) => monthStart(m, 1))}
      onToday={() => setMonth(monthStart(TODAY))}
    >
      <MonthGrid month={month} today={TODAY} bars={bars} />
    </Calendar>
  );
}

const meta = {
  title: 'Components/Calendar',
  component: MonthDemo,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          '모든 캘린더 공통 틀 (Figma 나의 태스크 > 나의 일정 454:18407 기준). `Calendar` = 흰 카드 + 제목 줄(CalendarToolbar: 제목 · ‹ › · 오늘 · 오른쪽 actions), 본문은 `MonthGrid`(월간) 또는 화면별 보기(주간 · 타임라인). 요일 일 빨강 · 토 파랑, 일요일 날짜 빨강, 다른 달 disabled, 오늘은 fill/neutral-weak 배경 + "오늘 N" SemiBold.',
      },
    },
  },
} satisfies Meta<typeof MonthDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 기간 막대 (마일스톤은 깃발). 여러 주에 걸치면 이어지는 쪽 모서리가 각져요 */
export const WithBars: Story = { args: { bars: BARS } };

/** 일정 없는 빈 달 */
export const Empty: Story = { args: {} };
