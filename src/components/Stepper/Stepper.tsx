import type { ReactNode } from 'react';
import { FieldFooter, FieldHeader, useFieldA11y } from '../Field/Field';
import { Icon } from '../Icon/Icon';
import type { IndicatorType } from '../Indicator/Indicator';
import styles from './Stepper.module.css';

export type StepperProps = {
  /** 필드 제목 */
  label: ReactNode;
  /** 필수/선택 표시 */
  indicator?: IndicatorType;
  /** 현재 값 */
  value: number;
  onChange: (value: number) => void;
  /** 값 뒤에 붙는 단위 (예: "명" → "4명"). 생략하면 숫자만 */
  unit?: string;
  /** 최소 (기본 0) */
  min?: number;
  /** 최대 (기본 제한 없음) */
  max?: number;
  /** 둘 다 막기 */
  disabled?: boolean;
  /** 아래 안내 (회색) */
  description?: ReactNode;
  /** [−] 버튼 스크린리더 이름. 기본 "{label} 줄이기" (label이 글자가 아니면 "줄이기") */
  decreaseLabel?: string;
  /** [+] 버튼 스크린리더 이름. 기본 "{label} 늘리기" (label이 글자가 아니면 "늘리기") */
  increaseLabel?: string;
  /** 묶음 id. 생략하면 자동으로 만들어요 */
  id?: string;
  className?: string;
};

/**
 * 숫자 스테퍼. [−] 값 [+], 끝값이면 해당 버튼이 막혀요.
 * 바뀐 값은 aria-live로 읽혀요.
 */
export function Stepper({
  label,
  indicator,
  value,
  onChange,
  unit = '',
  min = 0,
  max = Infinity,
  disabled = false,
  description,
  decreaseLabel,
  increaseLabel,
  id,
  className,
}: StepperProps) {
  const a11y = useFieldA11y({
    id,
    status: 'default',
    description,
    showDescription: true,
  });
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;
  const labelText = typeof label === 'string' ? label : undefined;

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <FieldHeader label={label} htmlFor={`${a11y.inputId}-decrease`} indicator={indicator} />
      <div
        id={a11y.inputId}
        role="group"
        aria-label={labelText}
        aria-describedby={a11y.ariaDescribedBy}
        className={styles.stepper}
      >
        <button
          id={`${a11y.inputId}-decrease`}
          type="button"
          className={styles.step}
          aria-label={decreaseLabel ?? [labelText, '줄이기'].filter(Boolean).join(' ')}
          disabled={!canDecrease}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Icon name="minus" size={16} />
        </button>
        <output className={styles.value} aria-live="polite">
          {value}
          {unit}
        </output>
        <button
          type="button"
          className={styles.step}
          aria-label={increaseLabel ?? [labelText, '늘리기'].filter(Boolean).join(' ')}
          disabled={!canIncrease}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          <Icon name="plus" size={16} />
        </button>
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

export default Stepper;
