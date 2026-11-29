import { useId, useRef, useState, type ReactNode } from 'react';
import { FieldFooter, FieldHeader, useFieldA11y } from '../../components/Field/Field';
import { Icon } from '../../components/Icon/Icon';
import type { IndicatorType } from '../../components/Indicator/Indicator';
import { DatePicker } from './DatePicker';
import { formatFullDate, formatShortDate, startOfDay } from './dateUtils';
import styles from './DateField.module.css';

export type DateFieldProps = {
  /** 필드 제목 (버튼과 연결돼요) */
  label: ReactNode;
  /** 필수/선택 표시. required면 버튼에 aria-required가 붙어요 */
  indicator?: IndicatorType;
  /** 선택된 날 (없으면 null) */
  value: Date | null;
  /** 날짜를 고르면 호출 */
  onChange: (date: Date) => void;
  /** 이 날보다 앞선 날은 고를 수 없어요 (예: 최종 마감일은 시작일부터) */
  minDate?: Date | null;
  /** 오늘. 값이 없을 때 보여줄 날짜와 달력의 처음 달에 써요 (스토리 고정용, 기본 진짜 오늘) */
  today?: Date;
  disabled?: boolean;
  /** 아래 안내 (회색) */
  description?: ReactNode;
  /** 버튼 id. 생략하면 자동으로 만들어요 */
  id?: string;
  /** 처음부터 달력을 연 상태로 (스토리·리뷰용) */
  defaultOpen?: boolean;
  className?: string;
};

/**
 * 새 팀 프로젝트 모달의 날짜 선택칸. 글자 입력 없이 버튼을 누르면 작은 달력(DatePicker)이 열려요.
 * 값이 없으면 오늘 날짜를 회색(quaternary)으로, 있으면 primary로 "11/11(수)"처럼 보여줘요.
 */
export function DateField({
  label,
  indicator,
  value,
  onChange,
  minDate,
  today: todayProp,
  disabled = false,
  description,
  id,
  defaultOpen = false,
  className,
}: DateFieldProps) {
  const [open, setOpen] = useState(defaultOpen && !disabled);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [fallbackToday] = useState(() => startOfDay(new Date()));
  const today = todayProp ? startOfDay(todayProp) : fallbackToday;
  const pickerId = `${useId()}-picker`;
  const a11y = useFieldA11y({
    id,
    status: 'default',
    description,
    showDescription: true,
  });
  const valueId = `${a11y.inputId}-value`;

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  return (
    <div className={[styles.field, className].filter(Boolean).join(' ')}>
      <FieldHeader label={label} htmlFor={a11y.inputId} indicator={indicator} />
      <button
        ref={buttonRef}
        id={a11y.inputId}
        type="button"
        className={[styles.button, value ? styles.filled : undefined].filter(Boolean).join(' ')}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? pickerId : undefined}
        aria-required={indicator === 'required' || undefined}
        aria-describedby={[valueId, a11y.ariaDescribedBy].filter(Boolean).join(' ')}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="calendar" size={16} className={styles.icon} />
        <span className={styles.text} aria-hidden>
          {formatShortDate(value ?? today)}
        </span>
        {/* 이름은 라벨("시작일"), 값은 설명으로 읽혀요 */}
        <span id={valueId} className={styles.srOnly}>
          {value ? formatFullDate(value) : '날짜를 선택해 주세요'}
        </span>
      </button>
      <FieldFooter
        description={description}
        descriptionId={a11y.descriptionId}
        errorId={a11y.errorId}
        hasDescription={a11y.hasDescription}
        hasError={false}
      />

      {open && (
        <DatePicker
          id={pickerId}
          aria-label={typeof label === 'string' ? `${label} 선택` : '날짜 선택'}
          anchorRef={buttonRef}
          value={value}
          minDate={minDate}
          today={today}
          onSelect={(d) => {
            onChange(d);
            close(true);
          }}
          onClose={(reason) => close(reason === 'escape')}
        />
      )}
    </div>
  );
}

export default DateField;
