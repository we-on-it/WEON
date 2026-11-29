import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../components/Button/Button';
import {
  WEEKDAY_LABELS,
  addDays,
  addMonths,
  formatFullDate,
  formatYearMonth,
  getMonthWeeks,
  isBeforeDay,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
} from './dateUtils';
import styles from './DatePicker.module.css';

export type DatePickerProps = {
  /** 달력을 붙일 버튼 (DateField). 위치 계산과 바깥 클릭 판정에 써요 */
  anchorRef: RefObject<HTMLElement | null>;
  /** 선택된 날 */
  value: Date | null;
  /** 날짜를 고르면 호출 */
  onSelect: (date: Date) => void;
  /** 닫아야 할 때 호출. reason=escape면 포커스를 버튼으로 돌려줘요 */
  onClose: (reason: 'escape' | 'outside') => void;
  /** 이 날보다 앞선 날은 고를 수 없어요 */
  minDate?: Date | null;
  /** 오늘 (값이 없을 때 처음 보여줄 달) */
  today: Date;
  /** 달력 박스 id (DateField의 aria-controls) */
  id?: string;
  /** 스크린리더용 이름 (예: "최종 마감일 선택") */
  'aria-label'?: string;
};

/** DateField와 달력 사이 간격 */
const OFFSET = 4;
/** 화면 가장자리와 최소 간격 */
const VIEWPORT_MARGIN = 8;

/**
 * 새 팀 프로젝트 모달의 작은 달력 (DateField 전용).
 * Popup 내용 영역이 overflow: auto라 잘리지 않게 document.body에 portal로 띄우고,
 * 버튼 위치를 기준으로 position: fixed로 붙여요 (아래 공간이 모자라면 위로).
 */
export function DatePicker({
  anchorRef,
  value,
  onSelect,
  onClose,
  minDate,
  today,
  id,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const min = minDate ? startOfDay(minDate) : null;
  const isDisabled = (d: Date) => (min ? isBeforeDay(d, min) : false);

  // 열면 선택된 날의 달, 없으면 오늘이 있는 달부터.
  // 단 minDate가 오늘보다 뒤면(예: 시작일이 다음 달) 전부 막힌 달이 열리지 않게 minDate의 달부터
  const [month, setMonth] = useState(() => startOfMonth(value ?? (min && isBeforeDay(today, min) ? min : today)));
  // 키보드 포커스가 있는 날 (선택된 날, 없으면 그 달 첫 선택 가능 날)
  const [focused, setFocused] = useState(() => value ?? firstSelectable(month, min));
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  /* ── 위치: 버튼 바로 아래 왼쪽 정렬, 모자라면 위로. 스크롤·리사이즈 때 다시 계산 ── */
  useLayoutEffect(() => {
    const place = () => {
      const anchor = anchorRef.current;
      const box = rootRef.current;
      if (!anchor || !box) return;
      const a = anchor.getBoundingClientRect();
      const height = box.offsetHeight;
      const width = box.offsetWidth;
      const below = a.bottom + OFFSET;
      const above = a.top - OFFSET - height;
      const fitsBelow = below + height <= window.innerHeight - VIEWPORT_MARGIN;
      const top = fitsBelow || above < VIEWPORT_MARGIN ? below : above;
      const left = Math.max(VIEWPORT_MARGIN, Math.min(a.left, window.innerWidth - VIEWPORT_MARGIN - width));
      setPosition((p) => (p && p.top === top && p.left === left ? p : { top, left }));
    };
    place();
    window.addEventListener('resize', place);
    // Popup 내용 영역 스크롤도 잡도록 capture
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
    // 달을 넘기면 줄 수(5·6줄)가 바뀌어 높이가 달라질 수 있어요
  }, [anchorRef, month]);

  /* ── 바깥 클릭으로 닫기 (DateField 버튼은 자기가 열고 닫으므로 제외) ── */
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onCloseRef.current('outside');
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [anchorRef]);

  /* ── 포커스: 열릴 때와 키보드로 옮길 때만 그날 버튼으로 (화살표 버튼으로 달을 넘길 땐 그대로) ── */
  const focusDayRef = useRef(true);
  useEffect(() => {
    // 위치가 정해지기 전(visibility: hidden)에는 포커스가 안 되므로 기다려요
    if (!focusDayRef.current || !position) return;
    focusDayRef.current = false;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${dayKey(focused)}"]`)?.focus();
  }, [focused, month, position]);

  const moveFocus = (next: Date) => {
    if (min && isBeforeDay(next, min)) next = min;
    focusDayRef.current = true;
    setFocused(next);
    if (!isSameMonth(next, month)) setMonth(startOfMonth(next));
  };

  const changeMonth = (delta: number) => {
    const nextMonth = addMonths(month, delta);
    setMonth(nextMonth);
    // 넘긴 달 안에 Tab으로 들어갈 날(roving tabindex)을 맞춰 둬요
    setFocused(value && isSameMonth(value, nextMonth) ? value : firstSelectable(nextMonth, min));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    // 달력 안 키는 Popup(document keydown: Esc 닫기 · Tab 가두기)까지 가지 않게 막아요
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onCloseRef.current('escape');
      return;
    }
    if (e.key === 'Tab') {
      // 달력 안에서만 돌아요: 이전 달 → 다음 달 → 날짜
      e.stopPropagation();
      const root = rootRef.current;
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>('button[tabindex="0"], button:not([tabindex])'));
      if (items.length === 0) return;
      e.preventDefault();
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : i === items.length - 1 ? 0 : i + 1;
      items[next].focus();
    }
  };

  const onDayKeyDown = (e: KeyboardEvent<HTMLButtonElement>, d: Date) => {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    if (e.key in step) {
      e.preventDefault();
      moveFocus(addDays(d, step[e.key]));
    } else if (e.key === 'Home') {
      e.preventDefault();
      moveFocus(addDays(d, -d.getDay()));
    } else if (e.key === 'End') {
      e.preventDefault();
      moveFocus(addDays(d, 6 - d.getDay()));
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const target = addMonths(d, e.key === 'PageUp' ? -1 : 1);
      const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      moveFocus(new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last)));
    }
    // Enter · Space는 button 기본 동작(click)으로 골라져요
  };

  const weeks = getMonthWeeks(month);

  return createPortal(
    <div
      ref={rootRef}
      id={id}
      role="dialog"
      aria-modal="false"
      aria-label={ariaLabel}
      className={styles.picker}
      style={position ? { top: position.top, left: position.left } : { visibility: 'hidden' }}
      onKeyDown={onKeyDown}
    >
      <div className={styles.header}>
        <Button variant="neutral-ghost" size="xsmall" icon="chevron-left" aria-label="이전 달" onClick={() => changeMonth(-1)} />
        <p className={styles.month} aria-live="polite">
          {formatYearMonth(month)}
        </p>
        <Button variant="neutral-ghost" size="xsmall" icon="chevron-right" aria-label="다음 달" onClick={() => changeMonth(1)} />
      </div>

      <div ref={gridRef} className={styles.table} role="grid" aria-label={formatYearMonth(month)}>
        <div className={styles.row} role="row">
          {WEEKDAY_LABELS.map((w, i) => (
            <span key={w} className={styles.weekday} data-weekday={i} role="columnheader" aria-label={`${w}요일`}>
              {w}
            </span>
          ))}
        </div>
        <div className={styles.body} role="rowgroup">
          {weeks.map((week) => (
            <div key={dayKey(week[0])} className={styles.row} role="row">
              {week.map((d) => {
                const inMonth = isSameMonth(d, month);
                if (!inMonth) {
                  // 앞뒤 달 날짜: 회색으로 보이기만 하고 고를 수 없어요
                  return (
                    <span key={dayKey(d)} role="gridcell" className={`${styles.day} ${styles.outside}`} aria-hidden>
                      {d.getDate()}
                    </span>
                  );
                }
                const disabled = isDisabled(d);
                const selected = value ? isSameDay(d, value) : false;
                return (
                  <span key={dayKey(d)} role="gridcell" aria-selected={selected}>
                    <button
                      type="button"
                      data-day={dayKey(d)}
                      className={[
                        styles.day,
                        styles.dayButton,
                        d.getDay() === 0 && styles.sunday,
                        isSameDay(d, today) && styles.today,
                        selected && styles.selected,
                        disabled && styles.disabled,
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      tabIndex={isSameDay(d, focused) ? 0 : -1}
                      aria-label={formatFullDate(d)}
                      aria-disabled={disabled || undefined}
                      onFocus={() => {
                        if (!isSameDay(d, focused)) setFocused(d);
                      }}
                      onClick={() => {
                        if (!disabled) onSelect(d);
                      }}
                      onKeyDown={(e) => onDayKeyDown(e, d)}
                    >
                      {d.getDate()}
                    </button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** 그 달에서 처음 고를 수 있는 날 (minDate 반영). 그 달 전체가 막혀 있으면 1일 */
function firstSelectable(month: Date, min: Date | null): Date {
  const first = startOfMonth(month);
  if (!min || !isBeforeDay(first, min)) return first;
  return isSameMonth(min, first) ? min : first;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export default DatePicker;
