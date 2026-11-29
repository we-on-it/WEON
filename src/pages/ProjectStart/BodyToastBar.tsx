import { useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ToastBar } from '../../components/ToastBar/ToastBar';

/**
 * 공용 ToastBar를 document.body에 그려요.
 * 팝업(Popup) 안에서 그리면 팝업에 transform이 남아 있어 position: fixed가 화면이 아니라 팝업 기준이 돼요
 * (토스트가 팝업 오른쪽으로 밀리고 폭이 좁아져 두 줄로 줄바꿈). body에 그리면 다른 화면 토스트처럼
 * 화면 아래 72 · 사이드바를 뺀 본문 가운데에 한 줄로 떠요 (z-index 1000이라 dim 100 위).
 * 사이드바 너비(--toastbar-area-start)는 원래 자리에서 읽어 body 쪽에도 그대로 넘겨요.
 */
export function BodyToastBar(props: ComponentProps<typeof ToastBar>) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [areaStart, setAreaStart] = useState('');

  useLayoutEffect(() => {
    if (!props.open || !anchorRef.current) return;
    setAreaStart(getComputedStyle(anchorRef.current).getPropertyValue('--toastbar-area-start').trim());
  }, [props.open]);

  const style = (
    areaStart ? { display: 'contents', '--toastbar-area-start': areaStart } : { display: 'contents' }
  ) as CSSProperties;

  return (
    <>
      {/* 원래 자리의 CSS 변수를 읽기 위한 빈 표시 (자리 차지 없음) */}
      <span ref={anchorRef} hidden />
      {createPortal(
        <div style={style}>
          <ToastBar {...props} />
        </div>,
        document.body,
      )}
    </>
  );
}

export default BodyToastBar;
