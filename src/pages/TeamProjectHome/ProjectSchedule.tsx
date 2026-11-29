import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuRadioGroup, MenuRadioItem } from '../../components/Dropdown/Dropdown';
import { FilterButton } from '../../components/FilterButton/FilterButton';
import { MilestoneBar } from '../../components/MilestoneBar/MilestoneBar';
import { MILESTONE_TYPES, MILESTONE_TYPE_LABEL, milestoneLabel, type MilestoneTypeValue } from '../../components/MilestoneChip/MilestoneChip';
import { accentStyle } from '../../lib/accentColor';
import { milestonePhase } from '../../mocks/queries';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import { SegmentedControl } from '../../components/SegmentedControl/SegmentedControl';
import type { ProjectEvent } from './projectData';
import styles from './ProjectSchedule.module.css';

const DAY = 86400000;
const dayNumber = (iso: string) => Date.parse(iso.slice(0, 10)) / DAY;
const date = (day: number) => new Date(day * DAY);
const isoDate = (day: number) => date(day).toISOString().slice(0, 10);
const monthStart = (day: number, offset = 0) => Date.UTC(date(day).getUTCFullYear(), date(day).getUTCMonth() + offset, 1) / DAY;
const range = (length: number) => Array.from({ length }, (_, i) => i);

function inPeriod(events: ProjectEvent[], first: number, length: number) {
  return events.flatMap(event => {
    const start = dayNumber(event.startAt);
    const end = dayNumber(event.endAt ?? event.startAt);
    if (end < first || start >= first + length) return [];
    return [{ event, start, end, columns: {
      gridColumn: (Math.max(start, first) - first + 1) + ' / ' + (Math.min(end, first + length - 1) - first + 2),
    } }];
  }).sort((a, b) => a.start - b.start || Number(b.event.kind === 'milestone') - Number(a.event.kind === 'milestone'));
}

/** 막대에 쓰는 이름. 마일스톤은 모든 화면 공통 표기 "유형 / 이름" */
const eventLabel = (event: ProjectEvent) =>
  event.kind === 'milestone' && event.milestoneType ? milestoneLabel({ type: event.milestoneType, name: event.title }) : event.title;

function Calendar({ month, today, events }: { month: number; today: number; events: ProjectEvent[] }) {
  const first = month - date(month).getUTCDay();
  const weeks = Math.ceil((monthStart(month, 1) - first) / 7);
  return <div aria-label="월간 캘린더">
    <div className={styles.weekdays}>{Array.from('일월화수목금토', day => <span key={day}>{day}</span>)}</div>
    {range(weeks).map(week => {
      const start = first + week * 7;
      return <div key={start} className={styles.week}>
        <div className={styles.dates}>{range(7).map(i => {
          const day = start + i;
          return <time key={day} dateTime={isoDate(day)} data-outside={monthStart(day) !== month}
            aria-current={day === today ? 'date' : undefined}>{day === today && '오늘 '}{date(day).getUTCDate()}</time>;
        })}</div>
        <div className={styles.bars}>{inPeriod(events, start, 7).map(({ event, columns }, i) =>
          <span className={styles.bar} key={i} title={eventLabel(event)} style={{ ...columns, ...accentStyle(event.color) }}>
            {event.kind === 'milestone' && <Icon name="flag" size={14} />}
            <span>{eventLabel(event)}</span></span>)}</div>
      </div>;
    })}
  </div>;
}

/** 한 화면에 보이는 날 수. 나머지는 가로 스크롤로 봐요 */
const VISIBLE_DAYS = 10;
/** 일정 앞뒤로 더 보여주는 날 수 */
const PADDING_DAYS = 5;

/**
 * 가로 스크롤 타임라인. 일정 · 마일스톤 전체 기간(앞뒤 5일 여유)을 그리고 한 화면에 10일씩 보여줘요.
 * focus가 바뀌면 그날이 가운데 오게 스크롤해요. 스크롤하면 화면 가운데 날을 onVisibleDayChange로 알려요.
 */
function Timeline({ focus, today, events, onCreate, onJump, onVisibleDayChange }: {
  focus: { day: number; key: number };
  today: number;
  events: ProjectEvent[];
  onCreate: () => void;
  onJump: (day: number) => void;
  onVisibleDayChange: (day: number) => void;
}) {
  const starts = events.map(event => dayNumber(event.startAt));
  const ends = events.map(event => dayNumber(event.endAt ?? event.startAt));
  const first = Math.min(today, focus.day, ...starts) - PADDING_DAYS;
  const last = Math.max(first + VISIBLE_DAYS - 1, today + PADDING_DAYS, focus.day + PADDING_DAYS, ...ends.map(end => end + PADDING_DAYS));
  const length = last - first + 1;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [dayWidth, setDayWidth] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  // 칸 너비 = 보이는 영역 / 10 (창 크기가 바뀌면 다시 재요)
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;
    const measure = () => setDayWidth(scroller.clientWidth / VISIBLE_DAYS);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  // focus(처음 · 오늘 · ←/→ 버튼 · 새로 만든 일정)를 가운데로
  useLayoutEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !dayWidth) return;
    scroller.scrollLeft = Math.max(0, (focus.day - first - (VISIBLE_DAYS - 1) / 2) * dayWidth);
    setScrollLeft(scroller.scrollLeft);
    // first는 일정이 늘면 바뀌지만, 그때마다 다시 가운데로 끌어오지 않아요
  }, [focus.key, dayWidth]);

  const viewFirst = dayWidth ? first + Math.floor(scrollLeft / dayWidth + 0.001) : first;
  const viewLast = viewFirst + VISIBLE_DAYS - 1;
  const centerDay = viewFirst + Math.floor(VISIBLE_DAYS / 2);
  useEffect(() => { onVisibleDayChange(centerDay); }, [centerDay, onVisibleDayChange]);

  const grid = { '--days': length, '--day': dayWidth + 'px' } as CSSProperties;
  return <div className={styles.timeline} aria-label="일정 타임라인">
    <div className={styles.scroller} ref={scrollRef} onScroll={e => setScrollLeft(e.currentTarget.scrollLeft)}>
      {dayWidth > 0 && <div className={styles.canvas} style={grid}>
        <div className={styles.days}>{range(length).map(i => {
          const day = first + i;
          const d = date(day);
          return <time key={day} dateTime={isoDate(day)} aria-current={day === today ? 'date' : undefined}>
            {d.getUTCDate() === 1 ? `${d.getUTCMonth() + 1}/1` : d.getUTCDate()}</time>;
        })}</div>
        <div className={styles.marker} style={{ left: (today - first + .5) * dayWidth }} />
        <div className={styles.tracks}>{inPeriod(events, first, length).map(({ event, start, end, columns }, i) => {
          if (event.kind !== 'milestone') {
            const time = !event.allDay && event.startAt.includes('T') ? event.startAt.slice(11, 16) + ' ' : '';
            return <div className={styles.track} key={i}><Badge size="large" shape="pill" type="brand-weak"
              className={styles.event} style={columns} title={event.title}>{time}{event.title}</Badge></div>;
          }
          return <div className={styles.track} key={i}><MilestoneBar style={columns} label={eventLabel(event)}
            status={milestonePhase(event, isoDate(today))}
            overflowStart={start < viewFirst && end >= viewFirst} overflowEnd={end > viewLast && start <= viewLast}
            onOverflowStartClick={() => onJump(start)} onOverflowEndClick={() => onJump(end)} /></div>;
        })}</div>
      </div>}
    </div>
    <Button size="large" variant="neutral-ghost" icon="plus" onClick={onCreate}>새로 만들기</Button>
  </div>;
}

type Props = {
  today: string;
  events: ProjectEvent[];
  initialView?: 'timeline' | 'calendar';
  /** 새로 만들기 [저장]. 마일스톤은 DB에 저장해요. 실패하면 Promise가 실패해 팝업에 알려요 */
  onAdd: (event: ProjectEvent) => void | Promise<void>;
  /** 새 태스크 버튼. 새 태스크 팝업은 TeamProjectHome이 띄워요 */
  onCreateTask: () => void;
};

export function ProjectSchedule({ today, events, initialView = 'timeline', onAdd, onCreateTask }: Props) {
  const current = dayNumber(today);
  const [view, setView] = useState(initialView);
  const [anchor, setAnchor] = useState(current);
  const [type, setType] = useState('모든 유형');
  const [editor, setEditor] = useState<'event' | null>(null);
  /** 타임라인이 가운데로 스크롤할 날 (key가 바뀔 때마다) */
  const [focus, setFocus] = useState({ day: current, key: 0 });
  const focusDay = (day: number) => setFocus(previous => ({ day, key: previous.key + 1 }));
  /** 타임라인 화면 가운데 날 (위쪽 'YYYY년 M월' 표시용) */
  const [visibleDay, setVisibleDay] = useState(current);
  const [newKind, setNewKind] = useState<'event' | 'milestone'>('event');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const openEditor = () => { setNewKind('event'); setSaveError(''); setEditor('event'); };
  const month = monthStart(anchor);
  const calendar = view === 'calendar';
  const visible = events.filter(event => type === '모든 유형' || (event.kind === 'milestone' ? '마일스톤' : '일정') === type);
  const shift = (step: number) => setAnchor(monthStart(anchor, step));
  return <section className={styles.schedule} data-schedule-view={view} aria-label="전체 일정">
    <header className={styles.heading}><div><h2>전체 일정</h2><p>마일스톤을 포함한 전체일정을 확인하세요</p></div>
      <Button size="small" icon="plus" onClick={onCreateTask}>새 태스크</Button></header>
    <div className={styles.panel}><div className={styles.tools}>
      <strong>{date(calendar ? anchor : visibleDay).getUTCFullYear()}년 {date(calendar ? anchor : visibleDay).getUTCMonth() + 1}월</strong>
      {calendar && <div className={styles.navigation}>{([-1, 1] as const).map(step => <button key={step}
        aria-label={(step < 0 ? '이전 ' : '다음 ') + '달'} onClick={() => shift(step)}>
        <Icon size={16} name={step < 0 ? 'chevron-left' : 'chevron-right'} /></button>)}</div>}
      <Button size="small" variant="neutral-weak" onClick={() => { setAnchor(current); focusDay(current); }}>오늘</Button>
      <div className={styles.filters}>
        <DropdownMenu trigger={<FilterButton applied={type !== '모든 유형'}>{type}</FilterButton>}>
          <MenuRadioGroup value={type} onValueChange={setType}>
            {['모든 유형', '일정', '마일스톤'].map(option => <MenuRadioItem key={option} value={option} label={option} />)}
          </MenuRadioGroup>
        </DropdownMenu>
      </div>
      <SegmentedControl variant="icon-first" aria-label="일정 보기" value={view} onValueChange={setView} options={[
        { value: 'calendar', label: '캘린더', icon: <Icon name="calendar" /> },
        { value: 'timeline', label: '타임라인', icon: <Icon name="list-rectangle" /> },
      ]} />
    </div>
    {calendar ? <Calendar month={month} today={current} events={visible} /> :
      <Timeline focus={focus} today={current} events={visible} onJump={focusDay} onVisibleDayChange={setVisibleDay} onCreate={openEditor} />}
    </div>
    {editor === 'event' && <Popup open title="새로 만들기" onClose={() => setEditor(null)}>
      <form className={styles.form} onSubmit={async e => {
        e.preventDefault();
        if (saving) return;
        const data = new FormData(e.currentTarget);
        const start = String(data.get('start')), end = String(data.get('end'));
        const title = String(data.get('title')).trim();
        if (!title || end < start) return;
        const milestone = newKind === 'milestone';
        setSaving(true); setSaveError('');
        try {
          await onAdd({ title, kind: newKind, startAt: start, endAt: end, allDay: true,
            milestoneType: milestone ? String(data.get('type')) as MilestoneTypeValue : undefined });
        } catch {
          setSaveError('저장하지 못했어요. 다시 시도해 주세요.');
          return;
        } finally {
          setSaving(false);
        }
        setAnchor(dayNumber(start)); focusDay(dayNumber(start)); setEditor(null);
      }}>
        <label>종류<select name="kind" value={newKind} onChange={e => setNewKind(e.target.value === 'milestone' ? 'milestone' : 'event')}>
          <option value="event">일정</option><option value="milestone">마일스톤</option></select></label>
        {newKind === 'milestone' && <label>유형<select name="type" defaultValue="production">
          {MILESTONE_TYPES.map(type => <option key={type} value={type}>{MILESTONE_TYPE_LABEL[type]}</option>)}</select></label>}
        <label>이름<input name="title" required pattern=".*\S.*" /></label>
        <label>시작일<input type="date" name="start" required defaultValue={isoDate(anchor)} onChange={e => {
          const end = e.currentTarget.form?.elements.namedItem('end') as HTMLInputElement;
          end.min = e.target.value;
          if (end.value < end.min) end.value = end.min;
        }} /></label>
        <label>종료일<input type="date" name="end" required defaultValue={isoDate(anchor)} min={isoDate(anchor)} /></label>
        {saveError && <p className={styles.formError} role="alert">{saveError}</p>}
        <Button type="submit" disabled={saving}>저장</Button>
      </form></Popup>}
  </section>;
}
