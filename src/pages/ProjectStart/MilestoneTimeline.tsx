import { useEffect, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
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
/** 이름을 입력하는 동안 막대 최소 너비 (하루짜리 막대에서도 입력칸이 보이게) */
const EDIT_MIN_WIDTH = 240;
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
  /**
   * 막대를 옮기거나 · 이름을 바꾸거나 · 추가 · 삭제했을 때. 이전 목록을 받아 새 목록을 돌려주는 함수로 넘겨요
   * (이름 확정과 추가가 한 번에 일어나도 서로 덮어쓰지 않게). useState의 setter를 그대로 넘기면 돼요
   */
  onChange: (update: (prev: GeneratedMilestone[]) => GeneratedMilestone[]) => void;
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
 * 막대는 끌어서 옮기고(프로젝트 기간 안으로 제한), 더블클릭(또는 Enter)으로 이름을 바꿔요.
 * "+ 새로 만들기"는 마지막 단계 다음 날부터 3일짜리 막대를 이름 입력 상태로 추가해요 (이름 없이 끝내면 지워요).
 */
export function MilestoneTimeline({
  startDate,
  endDate,
  today,
  milestones,
  onChange,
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
  /** 방금 "+ 새로 만들기"로 추가한 막대 (이름 없이 취소하면 지워요) */
  const [newId, setNewId] = useState<string | null>(null);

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

  const moveBy = (id: string, delta: number) =>
    onChange((prev) =>
      delta === 0
        ? prev
        : prev.map((x) =>
            x.id === id ? { ...x, startDate: addDays(x.startDate, delta), endDate: addDays(x.endDate, delta) } : x,
          ),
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
    if (commit && drag.active) moveBy(m.id, drag.delta);
  };

  /** 키보드: 막대에 포커스하고 ← → 로 하루씩 옮기고, Enter · F2로 이름 수정 */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, m: GeneratedMilestone) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      setEditingId(m.id);
      return;
    }
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const { start, length } = span(m);
    moveBy(m.id, clampMove(start, length, step).delta);
  };

  /* ── 이름 수정 끝: 빈 이름이면 막대를 지워요. 방금 추가한 막대를 Esc로 취소해도 지워요 ── */
  const finishRename = (m: GeneratedMilestone, title: string | null) => {
    const removing = title === null ? m.id === newId || !m.title : !title;
    setEditingId(null);
    setNewId(null);
    if (removing) onChange((prev) => prev.filter((x) => x.id !== m.id));
    else if (title !== null) onChange((prev) => prev.map((x) => (x.id === m.id ? { ...x, title } : x)));
  };

  /* ── "+ 새로 만들기": 마지막 단계 마감일 다음 날부터 3일 (최종 마감일을 넘으면 마감일까지) ── */
  const addMilestone = () => {
    const lastEnd = milestones.length ? milestones[milestones.length - 1].endDate : null;
    const projectEnd = addDays(endDate, 0);
    const start = lastEnd ? addDays(lastEnd, 1) : addDays(startDate, 0);
    const shownStart = start > projectEnd ? projectEnd : start;
    const end = addDays(shownStart, 2);
    const id = `new-${Date.now()}`;
    onChange((prev) => [
      ...prev,
      { id, title: '', startDate: shownStart, endDate: end > projectEnd ? projectEnd : end },
    ]);
    setNewId(id);
    setEditingId(id);
  };

  // 새 막대가 화면 밖이면 보이게. 가로(이 영역)는 바로 맞추고, 세로(팝업)는 부드럽게
  // (둘 다 부드럽게 하면 세로 스크롤이 가로 스크롤을 끊어요)
  useEffect(() => {
    const scroller = scrollRef.current;
    const slot = newId ? scroller?.querySelector<HTMLElement>(`[data-id="${newId}"]`) : null;
    if (!scroller || !slot) return;
    const left = Number(slot.dataset.left);
    const right = left + Number(slot.dataset.width);
    if (right > scroller.scrollLeft + scroller.clientWidth) scroller.scrollLeft = right - scroller.clientWidth + 8;
    if (left < scroller.scrollLeft) scroller.scrollLeft = Math.max(0, left - 8);
    slot.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [newId]);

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
                const editing = editingId === m.id;
                const periodLeft = (start + offset) * dayWidth;
                const periodWidth = length * dayWidth;
                // 이름 입력 중엔 최소 240으로 넓혀 보여줘요 (트랙 끝을 넘으면 왼쪽으로 당김). 확정하면 기간 너비로
                const width = editing ? Math.max(periodWidth, EDIT_MIN_WIDTH) : periodWidth;
                const left = editing ? Math.max(0, Math.min(periodLeft, trackWidth - width)) : periodLeft;
                const shownStart = addDays(m.startDate, offset);
                const shownEnd = addDays(m.endDate, offset);
                const blocked = isDragging ? drag.blocked : null;
                const state: MilestoneBarState = editing
                  ? 'editing'
                  : blocked
                    ? 'critical'
                    : isDragging
                      ? 'dragging'
                      : 'default';
                const tooltip =
                  blocked === 'end'
                    ? { text: `최종 마감일(${lastLabel}) 뒤로는 옮길 수 없어요`, type: 'critical' as const }
                    : blocked === 'start'
                      ? { text: `프로젝트 시작일(${firstLabel}) 앞으로는 옮길 수 없어요`, type: 'critical' as const }
                      : { text: formatPeriod(shownStart, shownEnd), type: 'neutral' as const };
                // 보이는 범위 밖으로 이어지는 막대는 경계에서 잘라 그리고 ← / → 를 붙여요 (끝이 화면 밖에 있어도 버튼이 보이게)
                const visibleLeft = viewport.scrollLeft;
                const visibleRight = viewport.scrollLeft + viewport.width;
                // 이름 입력 중인 막대는 자르지 않아요 (입력칸이 다 보이게)
                const inView = !editing && left < visibleRight && left + width > visibleLeft;
                const overflowStart = inView && left < visibleLeft - 1;
                const overflowEnd = inView && left + width > visibleRight + 1;
                const shownLeft = overflowStart ? visibleLeft : left;
                const shownWidth = (overflowEnd ? visibleRight : left + width) - shownLeft;
                return (
                  <li
                    key={m.id}
                    className={styles.barSlot}
                    style={{ top: i * BAR_STEP, left: shownLeft, width: shownWidth }}
                    data-id={m.id}
                    data-left={left}
                    data-width={width}
                    data-dragging={isDragging || undefined}
                  >
                    <MilestoneBar
                      label={m.title}
                      showStatus={false}
                      state={state}
                      tooltip={tooltip}
                      tabIndex={0}
                      aria-label={`${m.title || '이름 없음'}, ${formatPeriod(shownStart, shownEnd)}. 좌우 화살표로 하루씩 옮기고, Enter로 이름을 바꿔요`}
                      overflowStart={overflowStart}
                      overflowEnd={overflowEnd}
                      onOverflowStartClick={() => scrollTo(left - 8)}
                      onOverflowEndClick={() => scrollTo(left + width - viewport.width + 8)}
                      // 이름 수정은 더블클릭 (한 번 누르기 · 끌기와 겹치지 않게). Enter · 바깥 클릭 = 확정, Esc = 취소
                      onDoubleClick={() => setEditingId(m.id)}
                      onRename={(title) => finishRename(m, title)}
                      onRenameCancel={() => finishRename(m, null)}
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

          {/* "+ 새로 만들기": 마지막 막대 바로 아래, 가로 스크롤과 상관없이 왼쪽에 고정. 누르면 새 막대를 이름 입력 상태로 추가 */}
          {!overlay && (
            <div className={styles.addRow}>
              <span className={styles.addSticky}>
                <Button variant="neutral-ghost" size="large" icon="plus" onClick={addMilestone}>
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
