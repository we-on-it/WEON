import type { InputHTMLAttributes, Ref } from 'react';
import { Icon } from '../Icon/Icon';
import styles from './SearchField.module.css';

export type SearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  ref?: Ref<HTMLInputElement>;
  /** 바깥 상자에 붙는 className (폭 조절 등). 입력칸 자체 속성은 나머지 props로 전달돼요 */
  className?: string;
};

/**
 * Figma `Search Field` 컴포넌트 (node 995:2190).
 * 검색 아이콘 + 입력칸. state=focus(테두리)는 :focus-within, has-value는 입력값 유무로 자동 처리돼요.
 * 스크린리더용 이름이 필요하면 aria-label을 넘겨 주세요 (기본은 placeholder).
 */
export function SearchField({ className, placeholder = '검색', 'aria-label': ariaLabel, ...inputProps }: SearchFieldProps) {
  return (
    <label className={[styles.field, className].filter(Boolean).join(' ')}>
      <Icon name="search" size={20} className={styles.icon} />
      <input
        type="search"
        className={styles.input}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        {...inputProps}
      />
    </label>
  );
}

export default SearchField;
