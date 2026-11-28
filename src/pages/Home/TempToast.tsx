import { useCallback, useEffect, useRef, useState } from 'react';
import styles from './TempToast.module.css';

/** 토스트가 떠 있는 시간(ms) */
const TOAST_MS = 2500;

/**
 * TODO(ToastBar): ToastBar 컴포넌트가 생기면 그걸 쓰도록 바꾸고 이 파일은 지워 주세요.
 * 홈 화면 안에서만 쓰는 임시 토스트. 화면 아래 가운데에 잠깐 떴다 사라져요.
 * 영역(role="status")은 늘 있어서, 글자가 바뀌면 스크린리더가 읽어요.
 */
export function TempToast({ message }: { message: string | null }) {
  return (
    <div role="status" aria-live="polite">
      {message && <div className={styles.toast}>{message}</div>}
    </div>
  );
}

/** show(문구)로 토스트를 띄우고, 일정 시간 뒤 자동으로 닫아요 */
export function useTempToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), TOAST_MS);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);
  return { message, show };
}
