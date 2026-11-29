import type { InputHTMLAttributes } from 'react';
import { Icon } from '../../components/Icon/Icon';
import styles from './controls.module.css';

/*
 * 설정 화면에서만 쓰는 작은 입력 2개 (Figma checkbox 16 · Toggle 48×28).
 * 팀 컴포넌트에 아직 없어서 여기 두었어요. 다른 화면에서도 쓰게 되면 src/components로 옮기면 돼요.
 */

type BaseProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'size'> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** 스크린리더용 이름 (눈에 보이는 라벨이 따로 없을 때) */
  label: string;
};

/** Figma `checkbox` (16). 고름 = fill/brand + 흰 체크, 안 고름 = 테두리만 */
export function Checkbox({ checked, onCheckedChange, label, className, ...rest }: BaseProps) {
  return (
    <span className={[styles.checkbox, className].filter(Boolean).join(' ')} data-checked={checked || undefined}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        aria-label={label}
        {...rest}
      />
      <Icon name="check" size={16} className={styles.checkMark} />
    </span>
  );
}

/** Figma `Toggle` (48×28). 켜짐 = fill/brand, 꺼짐 = 회색. 스크린리더에는 스위치로 읽혀요 */
export function Toggle({ checked, onCheckedChange, label, className, ...rest }: BaseProps) {
  return (
    <span className={[styles.toggle, className].filter(Boolean).join(' ')} data-checked={checked || undefined}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onCheckedChange(e.target.checked)}
        aria-label={label}
        {...rest}
      />
      <span className={styles.knob} aria-hidden />
    </span>
  );
}
