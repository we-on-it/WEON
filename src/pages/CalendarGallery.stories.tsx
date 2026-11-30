import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState, type ReactNode } from 'react';
import { MOCK_NOW } from '../mocks/queries';
import { CalendarSection } from './Home/CalendarSection';
import { ScheduleTab } from './MyTasks/tabs/ScheduleTab';
import { DateField } from '../components/DateField/DateField';
import { ProjectSchedule } from './TeamProjectHome/ProjectSchedule';
import type { ProjectEvent } from './TeamProjectHome/projectData';

/** 프로젝트 일정 예시 (TeamProjectHome ScheduleTimeline 스토리와 같은 데이터) */
const SCHEDULE: ProjectEvent[] = [
  { title: '리서치', kind: 'milestone', startAt: '2026-11-10', endAt: '2026-11-18' },
  { title: '리서치', kind: 'milestone', startAt: '2026-11-19', endAt: '2026-11-25' },
  { title: '캡스톤 · 시안 마감일', startAt: '2026-11-04', allDay: true, color: 'pink' },
  { title: '졸준위 · 리서치', startAt: '2026-11-12', allDay: true, color: 'orange' },
  ...[[13, 13], [14, 14], [14, 15], [18, 18], [19, 19], [19, 20], [20, 21]].map(([start, end]) => ({
    title: '회의', startAt: '2026-11-' + start + 'T11:00:00+09:00', endAt: '2026-11-' + end + 'T12:00:00+09:00',
  })),
];

function Item({ title, source, children }: { title: string; source: string; children: ReactNode }) {
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <header>
        <h2 style={{ margin: 0 }}>{title}</h2>
        <code style={{ color: 'var(--foreground-tertiary)' }}>{source}</code>
      </header>
      {children}
    </section>
  );
}

function Schedule({ view }: { view: 'calendar' | 'timeline' }) {
  const [events, setEvents] = useState(SCHEDULE);
  return (
    <ProjectSchedule
      today="2026-11-11"
      events={events}
      initialView={view}
      team={{ id: 'gallery', name: 'MIDU', accent: 'teal' }}
      onAddEvent={async (input) =>
        setEvents((list) => [...list, { id: crypto.randomUUID(), kind: 'event', title: input.title, memo: input.memo,
          startAt: `${input.date}T${input.time ?? '00:00'}:00+09:00`, allDay: input.time === null }])}
      onUpdateEvent={async (event, input) =>
        setEvents((list) => list.map((e) => (e.id === event.id ? { ...e, title: input.title, memo: input.memo,
          startAt: `${input.date}T${input.time ?? '00:00'}:00+09:00`, allDay: input.time === null } : e)))}
      onDeleteItem={async (event) => setEvents((list) => list.filter((e) => e.id !== event.id))}
      milestoneTasks={() => []}
      onCreateTask={() => {}}
    />
  );
}

function Gallery() {
  const [date, setDate] = useState<Date | null>(null);
  return (
    <div style={{ width: 1502, padding: 40, display: 'flex', flexDirection: 'column', gap: 56, boxSizing: 'border-box' }}>
      <Item title="1. 나의 태스크 · 나의 일정 (기준)" source="MyTasks/tabs/ScheduleTab">
        <ScheduleTab now={MOCK_NOW} />
      </Item>
      <Item title="2. 홈 · 주간" source="Home/CalendarSection (WeekCalendar)">
        <CalendarSection now={MOCK_NOW} />
      </Item>
      <Item title="3. 홈 · 월간" source="Home/CalendarSection (MonthCalendar)">
        <CalendarSection now={MOCK_NOW} initialView="month" />
      </Item>
      <Item title="4. 팀 프로젝트 · 전체 일정 캘린더" source="TeamProjectHome/ProjectSchedule (calendar)">
        <Schedule view="calendar" />
      </Item>
      <Item title="5. 팀 프로젝트 · 전체 일정 타임라인" source="TeamProjectHome/ProjectSchedule (timeline)">
        <Schedule view="timeline" />
      </Item>
      <Item title="6. 날짜 선택 달력 (칸을 누르면 열려요)" source="components/DateField + DatePicker · 새 팀 프로젝트 · 새 태스크 마감일 · 전체 일정 새로 만들기에서 같이 써요">
        <div style={{ width: 320, minHeight: 380 }}>
          <DateField label="시작일" value={date} onChange={setDate} today={new Date('2026-11-11')} />
        </div>
      </Item>
    </div>
  );
}

const meta = {
  title: 'Gallery/Calendars',
  component: Gallery,
  parameters: { layout: 'fullscreen' },
  tags: ['!autodocs'],
} satisfies Meta<typeof Gallery>;

export default meta;

/** 프로젝트 안의 캘린더를 한 화면에 모아 봐요. 모두 components/Calendar 공통 규칙을 따라요 */
export const All: StoryObj<typeof meta> = {};
