import type { ReactNode } from 'react';
import { FieldFooter, FieldHeader, useFieldA11y } from '../../components/Field/Field';
import { Icon } from '../../components/Icon/Icon';
import type { IndicatorType } from '../../components/Indicator/Indicator';
import styles from './MemberStepper.module.css';

export type MemberStepperProps = {
  /** 필드 제목 */
  label: ReactNode;
  /** 필수/선택 표시 */
  indicator?: IndicatorType;
  /** 인원 수 */
  value: number;
  onChange: (value: number) => void;
  /** 최소 (기본 1) */
  min?: number;
  /** 최대 (기본 10) */
  max?: number;
  /** 둘 다 막기 */
  disabled?: boolean;
  /** 아래 안내 (회색) */
  description?: ReactNode;
  /** 묶음 id. 생략하면 자동으로 만들어요 */
  id?: string;
  className?: string;
};

/**
 * 새 팀 프로젝트 모달의 인원 수. [−] N명 [+], 끝값이면 해당 버튼이 막혀요.
 * 바뀐 값은 aria-live로 읽혀요.
 */
export function MemberStepper({
  label,
  indicator,
  value,
  onChange,
  min = 1,
  max = 10,
  disabled = false,
  description,
  id,
  className,
}: MemberStepperProps) {
  const a11y = useFieldA11y({
    id,
    status: 'default',
    description,
    showDescription: true,
  });
  const canDecrease = !disabled && value > min;
  const canIncrease = !disabled && value < max;

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <FieldHeader label={label} htmlFor={`${a11y.inputId}-decrease`} indicator={indicator} />
      <div
        id={a11y.inputId}
        role="group"
        aria-label={typeof label === 'string' ? label : undefined}
        aria-describedby={a11y.ariaDescribedBy}
        className={styles.stepper}
      >
        <button
          id={`${a11y.inputId}-decrease`}
          type="button"
          className={styles.step}
          aria-label="인원 줄이기"
          disabled={!canDecrease}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Icon name="minus" size={16} />
        </button>
        <output className={styles.value} aria-live="polite">
          {value}명
        </output>
        <button
          type="button"
          className={styles.step}
          aria-label="인원 늘리기"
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

export default MemberStepper;
