import { useEffect, useRef, useState } from 'react';
import styles from './ToastBar.module.css';

/** 자동으로 닫히기까지 (ms) */
export const TOAST_BAR_DURATION = 3000;
/** 닫힘 애니메이션(160ms)이 끝나지 않을 때 대신 치우기까지 (ms) */
const TOAST_BAR_EXIT_FALLBACK = 300;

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
 * 나타날 때 아래에서 살짝 올라오고, 닫힐 때 흐려지며 사라져요.
 * 홈 · 마일스톤 등 여러 화면에서 같이 써요. 위치는 화면이 CSS 변수 --toastbar-area-start(사이드바 영역 너비)로 알려 줘요.
 */
export function ToastBar({ open, message, undo = false, onUndo, onClose }: ToastBarProps) {
  const [paused, setPaused] = useState(false);
  // 닫힘 애니메이션이 끝날 때까지 남겨 둬요 (open이 false가 돼도 바로 빼지 않아요)
  const [shown, setShown] = useState(open);
  // 닫히는 동안 문구가 비워져도 마지막 문구를 보여줘요
  const [shownMessage, setShownMessage] = useState(message);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // 열릴 때·문구가 바뀔 때마다 3초를 새로 세요. 멈춘 동안(hover·focus)은 세지 않아요
  useEffect(() => {
    if (!open || paused) return;
    const timer = setTimeout(() => onCloseRef.current(), TOAST_BAR_DURATION);
    return () => clearTimeout(timer);
  }, [open, message, paused]);

  useEffect(() => {
    if (open) {
      setShown(true);
      setShownMessage(message);
    } else {
      setPaused(false);
    }
  }, [open, message]);

  // 닫힘 애니메이션이 끝나지 않는 경우(애니메이션이 꺼진 환경 등)에도 남지 않게 한 번 더 치워요
  useEffect(() => {
    if (open || !shown) return;
    const timer = setTimeout(() => setShown(false), TOAST_BAR_EXIT_FALLBACK);
    return () => clearTimeout(timer);
  }, [open, shown]);

  return (
    // 영역은 늘 있어서, 문구가 나타나면 스크린리더가 읽어요
    <div role="status" aria-live="polite" className={styles.region}>
      {(open || shown) && (
        <div
          className={styles.toastBar}
          data-state={open ? 'open' : 'closed'}
          onAnimationEnd={() => {
            if (!open) setShown(false);
          }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <p className={styles.message}>{open ? message : shownMessage}</p>
          {undo && (
            <button
              type="button"
              className={styles.undo}
              // 닫히는 중에는 다시 누를 수 없어요
              disabled={!open}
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
