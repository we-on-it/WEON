import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import styles from './SegmentedControl.module.css';

export const SEGMENTED_CONTROL_VARIANTS = ['text-only', 'icon-only', 'icon-first'] as const;
export type SegmentedControlVariant = (typeof SEGMENTED_CONTROL_VARIANTS)[number];

export type SegmentedControlOption<T extends string> = {
  /** 칸을 구분하는 값 */
  value: T;
  /** Figma `label`. icon-only에서는 화면에 안 보이고 스크린리더 이름으로만 쓰여요 */
  label: string;
  /** Figma `icon`. 24px 아이콘 (예: `<Icon name="calendar" />`). 색은 칸 상태에 따라 currentColor로 정해져요 */
  icon?: ReactNode;
};

export type SegmentedControlProps<T extends string> = {
  /** Figma `variant`. 글자만 · 아이콘만 · 아이콘+글자 (기본 text-only) */
  variant?: SegmentedControlVariant;
  /** 칸 목록 (보통 2개) */
  options: readonly SegmentedControlOption<T>[];
  /** 고른 칸의 value (Figma `selected`) */
  value: T;
  /** 칸을 누르거나 ←/→ 키로 옮기면 해당 value를 알려줘요 */
  onValueChange: (value: T) => void;
  /** 스크린리더용 묶음 이름 (예: "캘린더 보기") */
  'aria-label': string;
  className?: string;
};

/**
 * Figma `SegmentedControl` (칸: `SegmentedControlItem`). 보기 전환용 세그먼트 컨트롤.
 * 하나만 고를 수 있어서 role=radiogroup/radio로 그리고, ←/→/Home/End로 옮기면 바로 골라져요.
 * Tab 키로는 고른 칸 하나에만 들어와요.
 */
export function SegmentedControl<T extends string>({
  variant = 'text-only',
  options,
  value,
  onValueChange,
  className,
  'aria-label': ariaLabel,
}: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  const select = (index: number) => {
    const next = (index + options.length) % options.length;
    onValueChange(options[next].value);
    refs.current[next]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowDown: current + 1,
      ArrowLeft: current - 1,
      ArrowUp: current - 1,
      Home: 0,
      End: options.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    select(moves[e.key]);
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={[styles.root, className].filter(Boolean).join(' ')}
      onKeyDown={onKeyDown}
    >
      {options.map((option, i) => {
        const selected = i === current;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={variant === 'icon-only' ? option.label : undefined}
            tabIndex={selected ? 0 : -1}
            className={styles.item}
            data-variant={variant}
            onClick={() => onValueChange(option.value)}
          >
            {variant !== 'text-only' && option.icon && <span className={styles.icon}>{option.icon}</span>}
            {variant !== 'icon-only' && <span className={styles.label}>{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
