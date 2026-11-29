import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Button } from '../../components/Button/Button';
import { MilestoneBar, type MilestoneBarState } from '../../components/MilestoneBar/MilestoneBar';
import type { GeneratedMilestone } from './generateMilestones';
import { BodyToastBar } from './BodyToastBar';
import { DayHeader } from './DayHeader';
import { MilestoneNamePopover } from './MilestoneNamePopover';
import { formatSummaryDate } from './ProjectSummaryBar';
import { dayNumber, useDayGrid } from './useDayGrid';
import styles from './MilestoneTimeline.module.css';

/** 막대 세로 간격 (로딩 화면과 같음) */
const BAR_STEP = 64;
/** MilestoneBar size=sm 높이 */
const BAR_HEIGHT = 49;
/** 막대를 누르고 이만큼 움직여야 끌기로 봐요. 덜 움직이면 클릭(이름 편집 팝오버) */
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
   * (닫기 · 추가처럼 한 번에 여러 변경이 일어나도 서로 덮어쓰지 않게). useState의 setter를 그대로 넘기면 돼요
   */
  onChange: (update: (prev: GeneratedMilestone[]) => GeneratedMilestone[]) => void;
  /** 막대 영역 가운데 겹쳐 띄울 내용 (예: 생성 실패 안내) */
  overlay?: ReactNode;
  /** 막대 영역 최소 높이 (overlay를 로딩 화면과 같은 자리에 두려고) */
  minBarsHeight?: number;
};

/** 막대 전체 옮기기 · 왼쪽 끝(시작일) · 오른쪽 끝(마감일) 조절 */
type DragMode = 'move' | 'start' | 'end';

type Drag = {
  id: string;
  pointerId: number;
  mode: DragMode;
  startX: number;
  /** 끌기 시작할 때의 시작 · 끝 칸 */
  origStart: number;
  origEnd: number;
  /** 끌기 시작 전(작은 움직임)엔 false */
  active: boolean;
  /** 지금 보여줄 시작 · 끝 칸 (범위 안으로 자른 값) */
  start: number;
  end: number;
  /** 프로젝트 기간 밖으로 끌려고 하면 그 방향 */
  blocked: 'start' | 'end' | null;
};

/** 보이는 폭에 따라 막대 안에 보여줄 것: 전부(버튼 · 깃발 · 이름) / ← → 버튼만 / 없음 */
type BarContent = 'full' | 'arrows' | 'none';

/** MilestoneBar(sm) 좌우 안쪽 여백(10 × 2) + 테두리(1 × 2) */
const BAR_INSET = 22;
/** sm 기준: ← / → 버튼 24, 버튼 · 내용 사이 4, 깃발 16 + 4, 이름이 보일 최소 폭 24 */
const ARROW = 24;
const FULL_EXTRA = 4 + 16 + 4 + 24;

/**
 * "시작하기" 01 마일스톤 설정 · AI 생성 결과의 마일스톤 영역.
 * 월 · 날짜 줄(시작일~최종 마감일) + 오늘 표시 + 단계 막대(MilestoneBar, 계단식) + "+ 새로 만들기".
 * 하루 칸이 44보다 좁아지면 44로 고정하고 이 영역 안에서만 가로 스크롤해요 (날짜 줄과 막대가 같이).
 * 막대는 끌어서 옮기고, 양 끝을 끌어 시작일 · 마감일을 바꿔요 (하루 단위 · 최소 1일 · 프로젝트 기간 안으로 제한).
 * 막대를 누르면(또는 포커스 후 Enter · Space) 이름 편집 팝오버가 떠요: 이름 바꾸기 · 단계 삭제(되돌리기 토스트).
 * "+ 새로 만들기"는 기본 기간의 새 막대를 추가하고 바로 팝오버를 열어요 (이름 없이 닫으면 지워요).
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
  /** 이름 편집 팝오버가 열린 막대. isNew면 "+ 새로 만들기"로 방금 추가한 막대 (그냥 닫으면 지워요) */
  const [popover, setPopover] = useState<{ id: string; isNew: boolean } | null>(null);
  /** 단계 삭제 토스트 (되돌리기로 원래 자리 · 기간 그대로 복구). id가 바뀌면 3초를 새로 세요 */
  const [toast, setToast] = useState<{ key: number; item: GeneratedMilestone; index: number } | null>(null);
  /** 팝오버가 닫힌 뒤 포커스를 옮길 막대 id ('add'면 "+ 새로 만들기") */
  const focusAfterRef = useRef<string | null>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  /** 바깥을 눌러 팝오버를 닫은 그 누름으로는 막대를 끌지 않아요 (뗄 때까지) */
  const suppressDragRef = useRef(false);
  useEffect(() => {
    const release = () => {
      suppressDragRef.current = false;
    };
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);
    return () => {
      document.removeEventListener('pointerup', release, true);
      document.removeEventListener('pointercancel', release, true);
    };
  }, []);

  const span = (m: GeneratedMilestone) => {
    const start = dayNumber(m.startDate) - first;
    return { start, length: dayNumber(m.endDate) - dayNumber(m.startDate) + 1 };
  };

  /**
   * 원래 시작 · 끝 칸에서 delta일만큼 옮기거나(move) 한쪽 끝을 조절한(start · end) 결과.
   * 프로젝트 기간 밖으로는 못 나가고(그 방향을 blocked로), 기간은 최소 1일이에요
   */
  const applyDelta = (mode: DragMode, origStart: number, origEnd: number, delta: number) => {
    const last = dayCount - 1;
    if (mode === 'move') {
      const length = origEnd - origStart;
      const wanted = origStart + delta;
      if (wanted < 0) return { start: 0, end: length, blocked: 'start' as const };
      if (wanted + length > last) return { start: last - length, end: last, blocked: 'end' as const };
      return { start: wanted, end: wanted + length, blocked: null };
    }
    if (mode === 'start') {
      const wanted = origStart + delta;
      if (wanted < 0) return { start: 0, end: origEnd, blocked: 'start' as const };
      return { start: Math.min(wanted, origEnd), end: origEnd, blocked: null };
    }
    const wanted = origEnd + delta;
    if (wanted > last) return { start: origStart, end: last, blocked: 'end' as const };
    return { start: origStart, end: Math.max(wanted, origStart), blocked: null };
  };

  /** 시작 · 끝 칸으로 날짜를 바꿔요 */
  const setSpan = (id: string, start: number, end: number) =>
    onChange((prev) => prev.map((x) => (x.id === id ? { ...x, startDate: days[start], endDate: days[end] } : x)));

  const beginDrag = (e: PointerEvent<HTMLElement>, m: GeneratedMilestone, mode: DragMode) => {
    // 팝오버가 열린 동안엔 끌기 안 돼요 (바깥을 누르면 팝오버만 닫혀요)
    if (e.button !== 0 || popover || suppressDragRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { start, length } = span(m);
    const end = start + length - 1;
    setDrag({
      id: m.id,
      pointerId: e.pointerId,
      mode,
      startX: e.clientX,
      origStart: start,
      origEnd: end,
      active: false,
      start,
      end,
      blocked: null,
    });
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>, m: GeneratedMilestone) => {
    // 버튼(← →) · 입력칸에서 시작한 건 끌기가 아니에요
    if ((e.target as HTMLElement).closest('button, input')) return;
    beginDrag(e, m, 'move');
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>, m: GeneratedMilestone) => {
    if (!drag || drag.id !== m.id || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.active && Math.abs(dx) < DRAG_THRESHOLD) return;
    const next = applyDelta(drag.mode, drag.origStart, drag.origEnd, Math.round(dx / dayWidth));
    setDrag({ ...drag, active: true, ...next });
  };

  const endDrag = (e: PointerEvent<HTMLElement>, m: GeneratedMilestone, commit: boolean) => {
    if (!drag || drag.id !== m.id || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDrag(null);
    if (commit && drag.active && (drag.start !== drag.origStart || drag.end !== drag.origEnd)) {
      setSpan(m.id, drag.start, drag.end);
    }
    // 4px 넘게 움직이지 않고 뗀 막대 가운데 = 클릭 → 이름 편집 팝오버
    if (commit && !drag.active && drag.mode === 'move') setPopover({ id: m.id, isNew: false });
  };

  /** 양 끝 잡는 영역(기간 조절)에 붙일 이벤트 */
  const handleProps = (m: GeneratedMilestone, mode: 'start' | 'end') => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => beginDrag(e, m, mode),
    onPointerMove: (e: PointerEvent<HTMLElement>) => onPointerMove(e, m),
    onPointerUp: (e: PointerEvent<HTMLElement>) => endDrag(e, m, true),
    onPointerCancel: (e: PointerEvent<HTMLElement>) => endDrag(e, m, false),
  });

  /** 키보드: 막대에 포커스하고 ← → 로 하루씩 옮기고, Shift+← → 로 마감일 하루씩, Enter · Space로 이름 편집 팝오버 */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>, m: GeneratedMilestone) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setPopover({ id: m.id, isNew: false });
      return;
    }
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const { start, length } = span(m);
    const next = applyDelta(e.shiftKey ? 'end' : 'move', start, start + length - 1, step);
    setSpan(m.id, next.start, next.end);
  };

  /* ── 팝오버 닫기 ── */
  const closePopover = (focusId: string | null) => {
    focusAfterRef.current = focusId ?? 'add';
    setPopover(null);
  };

  /** 지운 막대의 위 막대 id (없으면 null → "+ 새로 만들기") */
  const idAbove = (id: string) => {
    const i = milestones.findIndex((x) => x.id === id);
    return i > 0 ? milestones[i - 1].id : null;
  };

  const submitName = (id: string, title: string) => {
    onChange((prev) => prev.map((x) => (x.id === id ? { ...x, title } : x)));
    closePopover(id);
  };

  /** Esc · 바깥 클릭: 변경 없이 닫기. 방금 추가한 막대면 지워요 (토스트 없음) */
  const cancelPopover = (id: string, isNew: boolean, reason: 'escape' | 'outside') => {
    if (reason === 'outside') suppressDragRef.current = true;
    if (isNew) {
      const above = idAbove(id);
      onChange((prev) => prev.filter((x) => x.id !== id));
      closePopover(above);
    } else closePopover(id);
  };

  /** 단계 삭제: 확인 없이 지우고 "단계를 삭제했어요" + 되돌리기 */
  const deleteMilestone = (id: string, isNew: boolean) => {
    const index = milestones.findIndex((x) => x.id === id);
    const item = milestones[index];
    const above = idAbove(id);
    onChange((prev) => prev.filter((x) => x.id !== id));
    closePopover(above);
    // 방금 추가한(이름 없는) 막대는 되돌릴 게 없어 토스트 없이
    if (item && !isNew) setToast({ key: Date.now(), item, index });
  };

  const undoDelete = () => {
    if (!toast) return;
    const { item, index } = toast;
    onChange((prev) => [...prev.slice(0, index), item, ...prev.slice(index)]);
    focusAfterRef.current = item.id;
    setToast(null);
  };

  // 팝오버가 닫히거나 되돌리면 정해 둔 곳으로 포커스 (막대 → 없으면 "+ 새로 만들기")
  useEffect(() => {
    const target = focusAfterRef.current;
    if (popover || !target) return;
    focusAfterRef.current = null;
    const bar = scrollRef.current?.querySelector<HTMLElement>(`[data-id="${target}"] > [tabindex]`);
    (bar ?? addButtonRef.current)?.focus({ preventScroll: true });
  });

  /*
   * "+ 새로 만들기": 마지막 단계 마감일 다음 날부터 3일 (최종 마감일을 넘으면 마감일까지).
   * 마지막 단계가 이미 최종 마감일에 끝나면 마감일 3일 전 ~ 마감일. 바로 이름 편집 팝오버를 열어요
   */
  const addMilestone = () => {
    const last = dayCount - 1;
    const lastEnd = milestones.length ? dayNumber(milestones[milestones.length - 1].endDate) - first : -1;
    let start = lastEnd + 1;
    let end = start + 2;
    if (start > last) {
      end = last;
      start = Math.max(0, last - 2);
    } else if (end > last) end = last;
    const id = `new-${Date.now()}`;
    onChange((prev) => [...prev, { id, title: '', startDate: days[start], endDate: days[end] }]);
    setPopover({ id, isNew: true });
  };

  // 새 막대가 화면 밖이면 보이게. 가로(이 영역)는 바로 맞추고, 세로(팝업)는 부드럽게
  // (둘 다 부드럽게 하면 세로 스크롤이 가로 스크롤을 끊어요)
  const newId = popover?.isNew ? popover.id : null;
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

  /** 팝오버를 붙일 막대 (렌더 뒤 DOM에서 찾아요) */
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setPopoverAnchor(
      popover ? (scrollRef.current?.querySelector<HTMLElement>(`[data-id="${popover.id}"]`) ?? null) : null,
    );
  }, [popover]);
  const popoverItem = popover ? milestones.find((x) => x.id === popover.id) : undefined;

  /* ── 보이는 범위 밖으로 이어지는 막대: ← / → 로 그쪽 끝까지 스크롤 ── */
  const scrollTo = (left: number) => scrollRef.current?.scrollTo({ left, behavior: 'smooth' });

  const barsHeight = Math.max(minBarsHeight, milestones.length ? (milestones.length - 1) * BAR_STEP + BAR_HEIGHT : 0);

  return (
    <>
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
                  const isDragging = drag?.id === m.id && drag.active;
                  const base = span(m);
                  // 끄는 중엔 끌고 있는 시작 · 끝 칸으로 보여줘요
                  const startIdx = isDragging ? drag.start : base.start;
                  const endIdx = isDragging ? drag.end : base.start + base.length - 1;
                  const left = startIdx * dayWidth;
                  const width = (endIdx - startIdx + 1) * dayWidth;
                  const shownStart = days[startIdx] ?? m.startDate;
                  const shownEnd = days[endIdx] ?? m.endDate;
                  const blocked = isDragging ? drag.blocked : null;
                  const state: MilestoneBarState = blocked ? 'critical' : isDragging ? 'dragging' : 'default';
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
                  // 보이는 폭에 따라 안의 내용: 버튼 · 깃발 · 이름이 다 들어가면 full(이름은 말줄임),
                  // ← / → 버튼만 들어가면 arrows, 그것도 안 되면 none (막대만)
                  const inner = shownWidth - BAR_INSET;
                  const arrows =
                    (overflowStart ? ARROW : 0) + (overflowEnd ? ARROW : 0) + (overflowStart && overflowEnd ? 8 : 0);
                  const content: BarContent =
                    inner < Math.max(arrows, 24) ? 'none' : arrows && inner < arrows + FULL_EXTRA ? 'arrows' : 'full';
                  return (
                    <li
                      key={m.id}
                      className={styles.barSlot}
                      style={{ top: i * BAR_STEP, left: shownLeft, width: shownWidth }}
                      data-id={m.id}
                      data-left={left}
                      data-width={width}
                      data-dragging={isDragging || undefined}
                      data-resizing={(isDragging && drag.mode !== 'move') || undefined}
                      data-content={content}
                    >
                      <MilestoneBar
                        size="sm"
                        label={m.title}
                        showStatus={false}
                        state={state}
                        tooltip={tooltip}
                        tabIndex={0}
                        aria-label={`${m.title || '이름 없음'}, ${formatPeriod(shownStart, shownEnd)}. 좌우 화살표로 하루씩 옮기고, Shift+좌우 화살표로 마감일을 바꾸고, Enter로 이름을 편집해요`}
                        overflowStart={overflowStart}
                        overflowEnd={overflowEnd}
                        onOverflowStartClick={() => scrollTo(left - 8)}
                        onOverflowEndClick={() => scrollTo(left + width - viewport.width + 8)}
                        aria-haspopup="dialog"
                        aria-expanded={popover?.id === m.id}
                        onPointerDown={(e) => onPointerDown(e, m)}
                        onPointerMove={(e) => onPointerMove(e, m)}
                        onPointerUp={(e) => endDrag(e, m, true)}
                        onPointerCancel={(e) => endDrag(e, m, false)}
                        onKeyDown={(e) => onKeyDown(e, m)}
                      />
                      {/* 기간 조절: 양 끝 안쪽 8px. 보이는 범위 밖으로 잘린 쪽엔 없어요 */}
                      {!overflowStart && (
                        <span
                          className={`${styles.handle} ${styles.handleStart}`}
                          aria-hidden
                          {...handleProps(m, 'start')}
                        />
                      )}
                      {!overflowEnd && (
                        <span
                          className={`${styles.handle} ${styles.handleEnd}`}
                          aria-hidden
                          {...handleProps(m, 'end')}
                        />
                      )}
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

            {/* "+ 새로 만들기": 마지막 막대 바로 아래, 가로 스크롤과 상관없이 왼쪽에 고정. 누르면 새 막대 + 이름 편집 팝오버 */}
            {!overlay && (
              <div className={styles.addRow}>
                <span className={styles.addSticky}>
                  <Button ref={addButtonRef} variant="neutral-ghost" size="large" icon="plus" onClick={addMilestone}>
                    새로 만들기
                  </Button>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 이름 편집 팝오버: 시작하기 팝업 패널 안, 막대 아래(모자라면 위) */}
      {popover && popoverItem && popoverAnchor && (
        <MilestoneNamePopover
          key={popover.id}
          anchor={popoverAnchor}
          initialName={popoverItem.title}
          onSubmit={(title) => submitName(popover.id, title)}
          onCancel={(reason) => cancelPopover(popover.id, popover.isNew, reason)}
          onDelete={() => deleteMilestone(popover.id, popover.isNew)}
        />
      )}

      {/* 단계 삭제 토스트 (되돌리기). 팝업 안이라 body에 그려서 화면 가운데 아래에 한 줄로 (BodyToastBar) */}
      <BodyToastBar
        key={toast?.key}
        open={toast !== null}
        message="단계를 삭제했어요"
        undo
        onUndo={undoDelete}
        onClose={() => setToast(null)}
      />
    </>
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
