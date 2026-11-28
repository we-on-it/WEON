import { useEffect, useRef, useState } from 'react';
import styles from './ToastBar.module.css';

/** 자동으로 닫히기까지 (ms) */
export const TOAST_BAR_DURATION = 3000;

export type ToastBarProps = {
  /** 보이는지. 3초 뒤 onClose가 불려요 (받은 쪽에서 false로 바꿔 주세요) */
  open: boolean;
  /** Figma 문구 (예: "유저리서치(인터뷰)를 11/19 – 11/24로 옮겼어요") */
  message: string;
  /** Figma `되돌리기`. 오른쪽 "되돌리기" 버튼 표시 (기본 false) */
  undo?: boolean;
  /** 되돌리기를 눌렀을 때. 누르면 토스트도 닫혀요 */
  onUndo?: () => void;
  /** 닫힐 때 (3초 지남 · 되돌리기 누름) */
  onClose: () => void;
};

/**
 * Figma `Toast` (ToastBar). 화면 아래에서 72, 사이드바를 뺀 본문 영역 가운데에 3초 동안 떠요.
 * 마우스를 올리거나 되돌리기에 포커스가 있는 동안은 닫히지 않아요.
 * 홈 · 마일스톤 등 여러 화면에서 같이 써요. 위치는 화면이 CSS 변수 --toastbar-area-start(사이드바 영역 너비)로 알려 줘요.
 */
export function ToastBar({ open, message, undo = false, onUndo, onClose }: ToastBarProps) {
  const [paused, setPaused] = useState(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // 열릴 때·문구가 바뀔 때마다 3초를 새로 세요. 멈춘 동안(hover·focus)은 세지 않아요
  useEffect(() => {
    if (!open || paused) return;
    const timer = setTimeout(() => onCloseRef.current(), TOAST_BAR_DURATION);
    return () => clearTimeout(timer);
  }, [open, message, paused]);

  useEffect(() => {
    if (!open) setPaused(false);
  }, [open]);

  return (
    // 영역은 늘 있어서, 문구가 나타나면 스크린리더가 읽어요
    <div role="status" aria-live="polite">
      {open && (
        <div
          className={styles.toastBar}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <p className={styles.message}>{message}</p>
          {undo && (
            <button
              type="button"
              className={styles.undo}
              onClick={() => {
                onUndo?.();
                onClose();
              }}
            >
              되돌리기
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default ToastBar;
