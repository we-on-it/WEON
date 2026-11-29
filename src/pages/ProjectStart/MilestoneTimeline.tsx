import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Button } from '../../components/Button/Button';
import { MilestoneBar, type MilestoneBarState } from '../../components/MilestoneBar/MilestoneBar';
import type { GeneratedMilestone } from './generateMilestones';
import { DayHeader } from './DayHeader';
import { formatSummaryDate } from './ProjectSummaryBar';
import { addDays, dayNumber, useDayGrid } from './useDayGrid';
import styles from './MilestoneTimeline.module.css';

/** 막대 세로 간격 (로딩 화면과 같음) */
const BAR_STEP = 72;
/** MilestoneBar 높이 */
const BAR_HEIGHT = 58;
/** 막대를 누르고 이만큼 움직여야 끌기로 봐요 (이름 클릭과 구분) */
const DRAG_THRESHOLD = 4;

const formatPeriod = (start: Date, end: Date) => `${formatSummaryDate(start)} – ${formatSummaryDate(end)}`;

export type MilestoneTimelineProps = {
  /** 프로젝트 시작일 · 최종 마감일. 날짜 줄이 이 기간을 보여주고, 끌기도 이 안으로 제한해요 */
  startDate: Date;
  endDate: Date;
  /** 오늘. 기간 안이면 빨간 원 + 세로선 */
  today: Date;
  milestones: GeneratedMilestone[];
  /** 막대를 옮기거나 이름을 바꿨을 때 */
  onChange: (milestones: GeneratedMilestone[]) => void;
  /** "+ 새로 만들기" (TODO: 다음 작업에서 동작) */
  onAdd?: () => void;
  /** 막대 영역 가운데 겹쳐 띄울 내용 (예: 생성 실패 안내) */
  overlay?: ReactNode;
  /** 막대 영역 최소 높이 (overlay를 로딩 화면과 같은 자리에 두려고) */
  minBarsHeight?: number;
};

type Drag = {
  id: string;
  pointerId: number;
  startX: number;
  origStart: number;
  /** 끌기 시작 전(작은 움직임)엔 false */
  active: boolean;
  /** 지금 옮긴 날짜 수 (범위 안으로 자른 값) */
  delta: number;
  /** 범위 밖으로 끌려고 하면 그 방향 */
  blocked: 'start' | 'end' | null;
};

/**
 * "시작하기" 01 마일스톤 설정 · AI 생성 결과의 마일스톤 영역.
 * 월 · 날짜 줄(시작일~최종 마감일) + 오늘 표시 + 단계 막대(MilestoneBar, 계단식) + "+ 새로 만들기".
 * 하루 칸이 44보다 좁아지면 44로 고정하고 이 영역 안에서만 가로 스크롤해요 (날짜 줄과 막대가 같이).
 * 막대는 끌어서 옮기고(프로젝트 기간 안으로 제한), 이름을 눌러 바꿀 수 있어요.
 */
export function MilestoneTimeline({
  startDate,
  endDate,
  today,
  milestones,
  onChange,
  onAdd,
  overlay,
  minBarsHeight = 0,
}: MilestoneTimelineProps) {
  const grid = useDayGrid({ startDate, endDate, today });
  const { scrollRef, viewport, first, dayCount, dayWidth, trackWidth, days, todayIndex } = grid;
  const showToday = grid.todayInRange;
  const lastLabel = formatSummaryDate(endDate).split('(')[0];
  const firstLabel = formatSummaryDate(startDate).split('(')[0];

  /* ── 끌기 ── */
  const [drag, setDrag] = useState<Drag | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const span = (m: GeneratedMilestone) => {
    const start = dayNumber(m.startDate) - first;
    return { start, length: dayNumber(m.endDate) - dayNumber(m.startDate) + 1 };
  };

  /** 원래 시작 칸에서 delta만큼 옮긴 결과 (기간 밖이면 잘라요) */
  const clampMove = (origStart: number, length: number, delta: number) => {
    const wanted = origStart + delta;
    const max = dayCount - length;
    if (wanted < 0) return { delta: -origStart, blocked: 'start' as const };
    if (wanted > max) return { delta: max - origStart, blocked: 'end' as const };
    return { delta, blocked: null };
  };

  const moveBy = (m: GeneratedMilestone, delta: number) =>
    delta === 0
      ? milestones
      : milestones.map((x) =>
          x.id === m.id ? { ...x, startDate: addDays(x.startDate, delta), endDate: addDays(x.endDate, delta) } : x,
        );

  const onPointerDown = (e: PointerEvent<HTMLDivElement>, m: GeneratedMilestone) => {
    if (e.button !== 0 || editingId) return;
    // 버튼(← → · 이름) · 입력칸에서 시작한 건 끌기가 아니에요
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({
      id: m.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      origStart: span(m).start,
      active: false,
      delta: 0,
      blocked: null,
    });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>, m: GeneratedMilestone) => {
    if (!drag || drag.id !== m.id || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.active && Math.abs(dx) < DRAG_THRESHOLD) return;
    const next = clampMove(drag.origStart, span(m).length, Math.round(dx / dayWidth));
    setDrag({ ...drag, active: true, ...next });
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>, m: GeneratedMilestone, commit: boolean) => {
    if (!drag || drag.id !== m.id || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDrag(null);
    if (commit && drag.active) onChange(moveBy(m, drag.delta));
  };

  /** 키보드: 막대에 포커스하고 ← → 로 하루씩 옮겨요 */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, m: GeneratedMilestone) => {
    if (e.target !== e.currentTarget) return;
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const { start, length } = span(m);
    const { delta } = clampMove(start, length, step);
    onChange(moveBy(m, delta));
  };

  /* ── 보이는 범위 밖으로 이어지는 막대: ← / → 로 그쪽 끝까지 스크롤 ── */
  const scrollTo = (left: number) => scrollRef.current?.scrollTo({ left, behavior: 'smooth' });

  const barsHeight = Math.max(minBarsHeight, milestones.length ? (milestones.length - 1) * BAR_STEP + BAR_HEIGHT : 0);

  return (
    <div className={styles.area}>
      <div ref={scrollRef} className={styles.scroller} onScroll={grid.onScroll}>
        <div className={styles.track} style={{ width: trackWidth }}>
          <DayHeader
            days={days}
            dayWidth={dayWidth}
            scrollLeft={viewport.scrollLeft}
            todayIndex={showToday ? todayIndex : -1}
            aria-label={`프로젝트 기간 ${firstLabel} ~ ${lastLabel}`}
          />

          <div className={styles.bars} style={{ height: barsHeight }}>
            {/* 오늘 세로선: 오늘 칸 가운데, 위 지름 12 원 + 2px 선, 막대 영역 끝까지 */}
            {showToday && (
              <span className={styles.todayLine} style={{ left: (todayIndex + 0.5) * dayWidth }} aria-hidden />
            )}

            <ol className={styles.barList} aria-label="프로젝트 단계">
              {milestones.map((m, i) => {
                const { start, length } = span(m);
                const isDragging = drag?.id === m.id && drag.active;
                const offset = isDragging ? drag.delta : 0;
                const left = (start + offset) * dayWidth;
                const width = length * dayWidth;
                const shownStart = addDays(m.startDate, offset);
                const shownEnd = addDays(m.endDate, offset);
                const blocked = isDragging ? drag.blocked : null;
                const state: MilestoneBarState =
                  editingId === m.id ? 'editing' : blocked ? 'critical' : isDragging ? 'dragging' : 'default';
                const tooltip =
                  blocked === 'end'
                    ? { text: `최종 마감일(${lastLabel}) 뒤로는 옮길 수 없어요`, type: 'critical' as const }
                    : blocked === 'start'
                      ? { text: `프로젝트 시작일(${firstLabel}) 앞으로는 옮길 수 없어요`, type: 'critical' as const }
                      : { text: formatPeriod(shownStart, shownEnd), type: 'neutral' as const };
                // 보이는 범위 밖으로 이어지는 막대는 경계에서 잘라 그리고 ← / → 를 붙여요 (끝이 화면 밖에 있어도 버튼이 보이게)
                const visibleLeft = viewport.scrollLeft;
                const visibleRight = viewport.scrollLeft + viewport.width;
                const inView = left < visibleRight && left + width > visibleLeft;
                const overflowStart = inView && left < visibleLeft - 1;
                const overflowEnd = inView && left + width > visibleRight + 1;
                const shownLeft = overflowStart ? visibleLeft : left;
                const shownWidth = (overflowEnd ? visibleRight : left + width) - shownLeft;
                return (
                  <li
                    key={m.id}
                    className={styles.barSlot}
                    style={{ top: i * BAR_STEP, left: shownLeft, width: shownWidth }}
                    data-dragging={isDragging || undefined}
                  >
                    <MilestoneBar
                      label={m.title}
                      showStatus={false}
                      state={state}
                      tooltip={tooltip}
                      tabIndex={0}
                      aria-label={`${m.title || '이름 없음'}, ${formatPeriod(shownStart, shownEnd)}. 좌우 화살표로 하루씩 옮길 수 있어요`}
                      overflowStart={overflowStart}
                      overflowEnd={overflowEnd}
                      onOverflowStartClick={() => scrollTo(left - 8)}
                      onOverflowEndClick={() => scrollTo(left + width - viewport.width + 8)}
                      onRenameStart={() => setEditingId(m.id)}
                      onRename={(title) => {
                        setEditingId(null);
                        onChange(milestones.map((x) => (x.id === m.id ? { ...x, title } : x)));
                      }}
                      onRenameCancel={() => setEditingId(null)}
                      onPointerDown={(e) => onPointerDown(e, m)}
                      onPointerMove={(e) => onPointerMove(e, m)}
                      onPointerUp={(e) => endDrag(e, m, true)}
                      onPointerCancel={(e) => endDrag(e, m, false)}
                      onKeyDown={(e) => onKeyDown(e, m)}
                    />
                  </li>
                );
              })}
            </ol>

            {overlay && (
              <div className={styles.overlay} style={{ left: viewport.scrollLeft + viewport.width / 2 }}>
                {overlay}
              </div>
            )}
          </div>

          {/* "+ 새로 만들기": 마지막 막대 바로 아래, 가로 스크롤과 상관없이 왼쪽에 고정 (TODO: 누르는 동작은 다음 작업) */}
          {!overlay && (
            <div className={styles.addRow}>
              <span className={styles.addSticky}>
                <Button variant="neutral-ghost" size="large" icon="plus" onClick={onAdd}>
                  새로 만들기
                </Button>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** 생성 실패 안내 (막대 영역 가운데, 로딩 안내 박스와 같은 자리 · 크기) */
export function MilestoneErrorBox({ onRetry, onManual }: { onRetry: () => void; onManual: () => void }) {
  return (
    <div className={styles.errorBox} role="alert">
      <p className={styles.errorText}>단계를 만들지 못했어요</p>
      <div className={styles.errorActions}>
        <Button variant="neutral-weak" size="xsmall" onClick={onRetry}>
          다시 시도
        </Button>
        <Button variant="neutral-solid" size="xsmall" onClick={onManual}>
          직접 만들기
        </Button>
      </div>
    </div>
  );
}

export default MilestoneTimeline;
