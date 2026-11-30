import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { WEEKDAY_LABELS, dayToDate, dayToIso, monthStart, weekdayOf } from './calendarDay';
import styles from './MonthGrid.module.css';

/** 여러 날에 걸치는 막대 (마일스톤 · 일정). start · end는 날짜 번호 (calendarDay) */
export type MonthGridBar = {
  id: string;
  start: number;
  end: number;
  label: string;
  /**
   * 팀 이름. 넘기면 "팀이름 / label"로 보여줘요.
   * 여러 팀이 한 캘린더에 섞이는 나의 일정에서만 넘기고, 한 팀만 보는 팀 프로젝트 일정에서는 넘기지 않아요
   */
  team?: string;
  /** 앞에 깃발 (마일스톤) */
  flag?: boolean;
  /** 툴팁 (기본 화면에 보이는 글자) */
  title?: string;
  /** 색 (accentStyle) */
  style?: CSSProperties;
  /** onBarMove를 넘겼을 때, 끌어서 다른 날로 옮길 수 있는 막대인지 (일정 · 마일스톤. 기간 길이는 그대로) */
  movable?: boolean;
};

export type MonthGridProps = {
  /** 보여줄 달 (그 달 아무 날짜 번호) */
  month: number;
  /** 오늘 날짜 번호 */
  today: number;
  /** 기간 막대 (나의 태스크 · 팀 프로젝트 일정) */
  bars?: MonthGridBar[];
  /** 날짜 아래 그날 내용 (홈 일정 칩). bars와 같이 쓰지 않아요 */
  renderDay?: (day: number) => ReactNode;
  /** 넘기면 칸에 마우스를 올렸을 때 날짜 옆에 '+'가 떠요. 누르면 그날 날짜 번호를 줘요 (일정 추가 · 시작일로) */
  onAddDay?: (day: number) => void;
  /** 팀 전체 일정에서 큰 추가 버튼 아래로 겹치는 막대를 밀어요. */
  reserveAddButtonSpace?: boolean;
  /** 넘기면 막대를 누를 수 있어요 (일정 팝오버). 누른 막대 id와 막대 요소(팝오버를 붙일 곳)를 줘요 */
  onBarClick?: (id: string, element: HTMLElement, point?: { x: number; y: number }) => void;
  /** 넘기면 movable 막대를 끌어 다른 날에 놓을 수 있어요. 옮긴 날 수(+ 뒤로 · - 앞으로)를 줘요 */
  onBarMove?: (id: string, days: number) => void;
  'aria-label'?: string;
  className?: string;
};

/* 막대 배치: 날짜 줄(34) 아래부터 20px 막대를 24 간격으로 쌓아요 */
const BAR_TOP = 34;
const BAR_STEP = 24;
const WEEK_MIN_HEIGHT = 128;

type Segment = { bar: MonthGridBar; col: number; span: number; lane: number; fromPrev: boolean; toNext: boolean };

/** 한 주(first ~ first+6)에 걸치는 막대 조각. 먼저 시작하고 긴 것부터 빈 줄(lane)에 넣어요 */
function layoutWeek(bars: MonthGridBar[], first: number, addColumn: number | undefined): { segments: (Segment & { top: number })[]; bottom: number } {
  const last = first + 6;
  const pieces = bars
    .filter((b) => b.end >= first && b.start <= last)
    .map((bar) => {
      const from = Math.max(bar.start, first);
      const to = Math.min(bar.end, last);
      return { bar, col: from - first, span: to - from + 1, fromPrev: bar.start < first, toNext: bar.end > last };
    })
    .sort((a, b) => a.col - b.col || b.span - a.span);

  const laneEnds: number[] = []; // 줄마다 마지막으로 찬 칸
  const segments = pieces.map((p) => {
    let lane = laneEnds.findIndex((endCol) => endCol < p.col);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = p.col + p.span - 1;
    return { ...p, lane, top: BAR_TOP + lane * BAR_STEP };
  });

  let bottom = BAR_TOP + laneEnds.length * BAR_STEP;
  if (addColumn !== undefined) {
    const nextTop = Array<number>(7).fill(BAR_TOP);
    // 위 여백 8 + 버튼 32 + 막대와의 간격 4
    nextTop[addColumn] = 44;
    for (const segment of [...segments].sort((a, b) => a.lane - b.lane)) {
      const end = segment.col + segment.span;
      segment.top = Math.max(segment.top, ...nextTop.slice(segment.col, end));
      nextTop.fill(segment.top + BAR_STEP, segment.col, end);
      bottom = Math.max(bottom, segment.top + BAR_STEP);
    }
  }
  return { segments, bottom };
}

/**
 * 월간 캘린더 격자 (Figma 나의 태스크 > 나의 일정 454:18407 기준, 모든 월간 캘린더 공통).
 * 요일 줄(일 빨강 · 토 파랑) + 주 단위 7칸. 일요일 날짜 빨강 · 다른 달 disabled ·
 * 오늘은 칸 배경 fill/neutral-weak + "N 오늘" SemiBold. 칸 최소 높이 128, 넘치면 그 주만 늘어나요.
 */
export function MonthGrid({ month: monthDay, today, bars, renderDay, onAddDay, reserveAddButtonSpace, 'aria-label': ariaLabel, className, onBarClick, onBarMove }: MonthGridProps) {
  const [hoverDay, setHoverDay] = useState<number>();
  const [focusDay, setFocusDay] = useState<number>();
  const largeAdd = !!onAddDay && reserveAddButtonSpace;
  const activeDay = hoverDay ?? focusDay;
  /* ── 막대 끌기: 4px 넘게 움직이면 끌기, 그 전에 떼면 누르기. 놓을 칸은 손가락 아래 칸(data-day) ── */
  const drag = useRef<{ id: string; pointerId: number; x: number; y: number; from: number; active: boolean } | null>(null);
  const [dragging, setDragging] = useState<{ id: string; over: number } | null>(null);
  const dayAt = (x: number, y: number) => {
    for (const el of document.elementsFromPoint(x, y)) {
      const day = (el as HTMLElement).closest?.<HTMLElement>('[data-day]')?.dataset.day;
      if (day) return Number(day);
    }
    return undefined;
  };
  const barHandlers = (bar: MonthGridBar) => {
    const canMove = !!onBarMove && !!bar.movable;
    if (!onBarClick && !canMove) return {};
    return {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.button !== 0) return;
        const from = dayAt(e.clientX, e.clientY);
        if (from === undefined) return;
        drag.current = { id: bar.id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, from, active: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId || !canMove) return;
        if (!d.active && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
        d.active = true;
        const over = dayAt(e.clientX, e.clientY);
        if (over !== undefined) setDragging({ id: d.id, over });
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!d || d.pointerId !== e.pointerId) return;
        drag.current = null;
        setDragging(null);
        if (d.active) {
          const over = dayAt(e.clientX, e.clientY);
          if (over !== undefined && over !== d.from) onBarMove?.(d.id, over - d.from);
        } else {
          onBarClick?.(d.id, e.currentTarget, { x: e.clientX, y: e.clientY });
        }
      },
      onPointerCancel: () => {
        drag.current = null;
        setDragging(null);
      },
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if ((e.key === 'Enter' || e.key === ' ') && onBarClick) {
          e.preventDefault();
          onBarClick(bar.id, e.currentTarget);
        }
      },
    };
  };
  /** 끄는 막대가 놓일 칸 (막대 길이만큼) */
  const draggingBar = dragging && bars?.find((b) => b.id === dragging.id);
  const dropFrom = draggingBar && drag.current ? draggingBar.start + (dragging.over - drag.current.from) : undefined;
  const dropTo = draggingBar && dropFrom !== undefined ? dropFrom + (draggingBar.end - draggingBar.start) : undefined;

  const month = monthStart(monthDay);
  const first = month - weekdayOf(month);
  const weekCount = Math.ceil((monthStart(month, 1) - first) / 7);
  const monthNumber = dayToDate(month).getUTCMonth() + 1;

  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')}>
      <div className={styles.weekdays} aria-hidden>
        {WEEKDAY_LABELS.map((w, i) => (
          <span key={w} data-weekday={i}>
            {w}
          </span>
        ))}
      </div>

      <div className={styles.grid} role="grid" aria-label={ariaLabel ?? `${monthNumber}월 캘린더`}>
        {Array.from({ length: weekCount }, (_, week) => {
          const start = first + week * 7;
          const addColumn = largeAdd && activeDay !== undefined && activeDay >= start && activeDay < start + 7
            ? activeDay - start : undefined;
          const { segments, bottom } = bars ? layoutWeek(bars, start, addColumn) : { segments: [], bottom: BAR_TOP };
          const minHeight = Math.max(WEEK_MIN_HEIGHT, bottom + 4);
          return (
            <div key={start} className={styles.week} role="row" style={{ minHeight }}
              onPointerMove={largeAdd ? (event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                setHoverDay(start + Math.min(6, Math.max(0, Math.floor((event.clientX - rect.left) * 7 / rect.width))));
              } : undefined}
              onPointerLeave={largeAdd ? () => setHoverDay(undefined) : undefined}
            >
              {WEEKDAY_LABELS.map((w, col) => {
                const day = start + col;
                const d = dayToDate(day);
                const isToday = day === today;
                const content = renderDay?.(day);
                return (
                  <div
                    key={day}
                    role="gridcell"
                    className={styles.cell}
                    data-today={isToday || undefined}
                    data-outside={monthStart(day) !== month || undefined}
                    data-sunday={col === 0 || undefined}
                    data-addable={onAddDay && !largeAdd ? true : undefined}
                    data-large-add={largeAdd || undefined}
                    data-active={largeAdd && day === activeDay || undefined}
                    data-day={day}
                    data-drop={dropFrom !== undefined && dropTo !== undefined && day >= dropFrom && day <= dropTo ? true : undefined}
                  >
                    <time dateTime={dayToIso(day)} className={styles.date} aria-current={isToday ? 'date' : undefined}>
                      <span aria-hidden>
                        {d.getUTCDate()}
                        {isToday && ' 오늘'}
                      </span>
                      <span className={styles.srOnly}>
                        {d.getUTCMonth() + 1}월 {d.getUTCDate()}일 {w}요일{isToday && ', 오늘'}
                      </span>
                    </time>
                    {largeAdd && onAddDay && (
                      <Button size="xsmall" variant="neutral-weak" icon="plus" className={styles.projectAdd}
                        aria-label={`${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일에 일정 추가`}
                        onFocus={() => { setHoverDay(undefined); setFocusDay(day); }}
                        onBlur={() => setFocusDay(undefined)} onClick={() => onAddDay(day)} />
                    )}
                    {onAddDay && !largeAdd && (
                      <button
                        type="button"
                        className={styles.add}
                        onClick={() => onAddDay(day)}
                        aria-label={`${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일에 일정 추가`}
                      >
                        <Icon name="plus" size={16} />
                      </button>
                    )}
                    {content && <div className={styles.content}>{content}</div>}
                  </div>
                );
              })}
              {segments.map(({ bar, col, span, top, fromPrev, toNext }) => {
                const text = bar.team ? `${bar.team} / ${bar.label}` : bar.label;
                const interactive = !!onBarClick || (!!onBarMove && !!bar.movable);
                return (
                  <div
                    key={bar.id}
                    className={styles.bar}
                    style={{ '--col': col, '--span': span, top, ...bar.style } as CSSProperties}
                    title={bar.title ?? text}
                    data-from-prev={fromPrev || undefined}
                    data-to-next={toNext || undefined}
                    data-interactive={interactive || undefined}
                    data-movable={(onBarMove && bar.movable) || undefined}
                    data-dragging={dragging?.id === bar.id || undefined}
                    {...(interactive ? { role: 'button', tabIndex: 0, 'aria-label': `${text} 열기${onBarMove && bar.movable ? ' · 끌어서 다른 날로 옮길 수 있어요' : ''}` } : {})}
                    {...barHandlers(bar)}
                  >
                    {/* 깃발 = 마일스톤. 지난주에서 이어진 막대에는 다시 붙이지 않아요 */}
                    {bar.flag && !fromPrev && <Icon name="flag" fill size={12} className={styles.flag} />}
                    <span className={styles.barLabel}>{text}</span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MonthGrid;
