import styles from './StepChips.module.css';

/** 1 마일스톤 설정 · 2 그라운드 룰 설정 */
export type ProjectStartStep = 1 | 2;

const STEPS: { step: ProjectStartStep; label: string }[] = [
  { step: 1, label: '01 마일스톤 설정' },
  { step: 2, label: '02 그라운드 룰 설정' },
];

export type StepChipsProps = {
  /** 지금 단계 (활성 칩) */
  current: ProjectStartStep;
  className?: string;
};

/**
 * "시작하기" 팝업 단계 칩. 보여주기만 하고 누를 수 없어요.
 * 지금 단계는 brand 색 + aria-current="step"
 */
export function StepChips({ current, className }: StepChipsProps) {
  return (
    <ol className={[styles.steps, className].filter(Boolean).join(' ')} aria-label="진행 단계">
      {STEPS.map(({ step, label }) => (
        <li
          key={step}
          className={[styles.chip, step === current && styles.current].filter(Boolean).join(' ')}
          aria-current={step === current ? 'step' : undefined}
        >
          {label}
        </li>
      ))}
    </ol>
  );
}

export default StepChips;
