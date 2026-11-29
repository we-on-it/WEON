import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { FieldFooter, FieldHeader, useFieldA11y } from '../../components/Field/Field';
import type { IndicatorType } from '../../components/Indicator/Indicator';
import styles from './TeamColorPicker.module.css';

export const TEAM_COLORS = ['orange', 'teal', 'purple', 'pink'] as const;
export type TeamColor = (typeof TEAM_COLORS)[number];

const COLOR_LABELS: Record<TeamColor, string> = {
  orange: '주황',
  teal: '청록',
  purple: '보라',
  pink: '분홍',
};

export type TeamColorPickerProps = {
  /** 필드 제목 */
  label: ReactNode;
  /** 필수/선택 표시. required면 radiogroup에 aria-required가 붙어요 */
  indicator?: IndicatorType;
  /** 고른 색 (처음엔 null) */
  value: TeamColor | null;
  onChange: (color: TeamColor) => void;
  /** 아래 안내 (회색) */
  description?: ReactNode;
  disabled?: boolean;
  /** radiogroup id. 생략하면 자동으로 만들어요 */
  id?: string;
  className?: string;
};

/**
 * 새 팀 프로젝트 모달의 팀 색. 32px 원 4개(주황 · 청록 · 보라 · 분홍) 중 하나를 골라요.
 * radiogroup이라 Tab으로 한 번 들어가고 방향키로 옮기며 골라요.
 */
export function TeamColorPicker({
  label,
  indicator,
  value,
  onChange,
  description,
  disabled = false,
  id,
  className,
}: TeamColorPickerProps) {
  const a11y = useFieldA11y({
    id,
    status: 'default',
    description,
    showDescription: true,
  });
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);
  // Tab으로 들어올 칸: 고른 색, 없으면 첫 칸
  const tabIndexOf = value ? TEAM_COLORS.indexOf(value) : 0;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const delta =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + TEAM_COLORS.length) % TEAM_COLORS.length;
    onChange(TEAM_COLORS[next]);
    itemsRef.current[next]?.focus();
  };

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <FieldHeader label={label} htmlFor={a11y.inputId} indicator={indicator} />
      <div
        id={a11y.inputId}
        role="radiogroup"
        aria-label={typeof label === 'string' ? label : undefined}
        aria-required={indicator === 'required' || undefined}
        aria-disabled={disabled || undefined}
        aria-describedby={a11y.ariaDescribedBy}
        className={styles.group}
      >
        {TEAM_COLORS.map((color, i) => {
          const checked = value === color;
          return (
            <button
              key={color}
              ref={(el) => {
                itemsRef.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={COLOR_LABELS[color]}
              tabIndex={i === tabIndexOf ? 0 : -1}
              disabled={disabled}
              className={[styles.swatch, styles[color], checked && styles.checked].filter(Boolean).join(' ')}
              onClick={() => onChange(color)}
              onKeyDown={(e) => onKeyDown(e, i)}
            />
          );
        })}
      </div>
      <FieldFooter
        description={description}
        descriptionId={a11y.descriptionId}
        errorId={a11y.errorId}
        hasDescription={a11y.hasDescription}
        hasError={false}
      />
    </div>
  );
}

export default TeamColorPicker;
